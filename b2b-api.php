<?php
declare(strict_types=1);
/**
 * Roma B2B / Account Opening Workflow (v1.0)
 * Extends the EXISTING Roma encrypted-state engine. No credentials, customer
 * files, or database exports live in this Git repository.
 */
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
$romaRoot=is_file(__DIR__.'/app/core.php')?__DIR__:dirname(__DIR__);
require $romaRoot.'/app/core.php';
require __DIR__.'/staff-permissions.php';
require __DIR__.'/integration-runtime.php';
require __DIR__.'/bird-routing.php';
require __DIR__.'/bird-email.php';
require __DIR__.'/bird-control.php';
require __DIR__.'/bird-login.php';

$secure=(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off')||($_SERVER['SERVER_PORT']??'')==443;
$dev=getenv('ROMA_DEV')==='1'&&in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
session_name('ROMAB2B_'.substr(hash('sha256',$romaRoot),0,10));
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);
session_start();
$_SESSION['csrf']??=bin2hex(random_bytes(24));

/** Small, strictly typed helpers to protect the legacy state from malformed submissions. */
function b2bValue(mixed $v,int $max=200,bool $required=false): string {
    requireThat(is_string($v)||is_numeric($v),'invalid_input');
    $s=trim((string)$v);
    requireThat(mb_strlen($s,'UTF-8')<=$max && (!$required || $s!==''),'invalid_input');
    return $s;
}
function b2bObj(mixed $value):array {requireThat(is_array($value),'invalid_input'); return $value;}
function b2bArray(mixed $value,int $max=12):array {
    requireThat(is_array($value) && array_is_list($value) && count($value)<=$max,'invalid_input');
    return $value;
}
function b2bOptionalDate(mixed $value): string {
    $v=b2bValue($value??'',10);
    requireThat($v==='' || preg_match('/^\d{4}-\d\d-\d\d$/D',$v)===1,'invalid_input');
    return $v;
}
function b2bText(mixed $v,int $max=300):string {return b2bValue($v??'',$max);}
function b2bMoney(mixed $v):string {
    $s=b2bValue($v??'',70,true);
    requireThat(is_numeric($s) && (float)$s>0 && (float)$s<=100000000,'invalid_amount');
    return $s;
}
function b2bDigits(mixed $input,int $length,string $error,bool $endWithThree=false):string {
    $raw=b2bValue($input??'',$length*4,true);
    $raw=strtr($raw,['٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9','۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9']);
    requireThat(preg_match('/^[0-9]{'.$length.'}$/D',$raw)===1 && (!$endWithThree || str_ends_with($raw,'3')),$error,422);
    return $raw;
}
function b2bOptionalPostal(mixed $input):string {
    $v=trim((string)($input??''));
    return $v===''?'':b2bDigits($v,5,'invalid_postal_code');
}
function b2bCoordinate(mixed $v,bool $latitude):string {
    $s=b2bValue($v??'',24);
    if($s==='')return '';
    requireThat(is_numeric($s) && abs((float)$s)<=($latitude?90:180),'invalid_coordinate');
    return $s;
}
function b2bContactEmail(mixed $input,bool $required=false):string {
    $email=strtolower(b2bValue($input??'',200,$required));
    requireThat($email==='' || filter_var($email,FILTER_VALIDATE_EMAIL)!==false,'invalid_email');
    return $email;
}
function b2bContactPhone(mixed $input,bool $required=false):string {
    $phone=b2bValue($input??'',40,$required);
    $compact=preg_replace('/[().\s-]+/u','',$phone);
    requireThat($phone==='' || preg_match('/^\+?[0-9]{7,15}$/D',$compact??'')===1,'invalid_contact_phone');
    return $phone;
}
function b2bPerson(array $row):array {
    return [
      'name'=>b2bText($row['name']??'',130),
      'nationality'=>b2bText($row['nationality']??'',60),
      'identity_number'=>b2bText($row['identity_number']??'',80),
      'phone'=>b2bContactPhone($row['phone']??''),
      'email'=>b2bContactEmail($row['email']??''),
    ];
}
function b2bSanitizeApplication(array $raw):array {
    $type=b2bValue($raw['account_type']??'',12,true);
    requireThat(in_array($type,['cash','credit'],true),'invalid_account_type');
    $legal=b2bObj($raw['legal']??[]);
    $owner=b2bObj($raw['owner']??[]);
    $location=b2bObj($raw['location']??[]);
    $purchasing=b2bObj($raw['purchasing']??[]);
    $people=b2bObj($raw['people']??[]);
    $company=b2bValue($legal['company']??'',150,true);
    $registration=b2bDigits($legal['registration']??'',10,'invalid_registration');
    $vat=b2bDigits($legal['vat']??'',15,'invalid_vat',true);
    $sector=b2bValue($legal['sector']??'',80,true);
    requireThat(in_array($sector,['retail','hospitality','distribution','other'],true),'invalid_input');
    $name=b2bValue($owner['name']??'',150,true);
    $phone=b2bContactPhone($owner['phone']??'',true);
    $email=strtolower(b2bValue($owner['email']??'',200,true));
    requireThat(filter_var($email,FILTER_VALIDATE_EMAIL)!==false,'invalid_email');
    requireThat($email===strtolower(b2bValue($owner['email_confirmation']??'',200,true)),'email_mismatch');
    $applicant=null;
    if(isset($raw['applicant'])){
      $contact=b2bObj($raw['applicant']);
      $applicant=[
        'name'=>b2bValue($contact['name']??'',150,true),
        'phone'=>b2bContactPhone($contact['phone']??'',true),
        'email'=>b2bContactEmail($contact['email']??'',true)
      ];
    }
    $creditDays=b2bText($purchasing['requested_credit_days']??'',2);
    if($type==='credit')requireThat(in_array($creditDays,['30','45','60','90'],true),'invalid_credit_days');
    $categories=array_values(array_unique(array_map(fn($value)=>b2bText($value,20),b2bArray($purchasing['categories']??[],2))));
    requireThat(array_diff($categories,['beverages','food'])===[],'invalid_product_categories');
    $city=b2bValue($location['city']??'',100,true);
    $address=b2bValue($location['address']??'',1000,true);
    $building=b2bDigits($location['building_number']??'',4,'invalid_building_number');
    $postal=b2bDigits($location['postal_code']??'',5,'invalid_postal_code');
    $branchItems=[];
    foreach(b2bArray($location['branches']??[],12) as $branch) {
       $branch=b2bObj($branch);
       $branchItems[]=[
          'name'=>b2bText($branch['name']??'',120),
          'city'=>b2bText($branch['city']??'',100),
          'address'=>b2bText($branch['address']??'',600),
          'postal_code'=>b2bOptionalPostal($branch['postal_code']??''),
          'latitude'=>b2bText($branch['latitude']??'',24),
          'longitude'=>b2bText($branch['longitude']??'',24),
       ];
    }
    $purchasers=[];$receivers=[];$accountants=[];
    foreach(['purchasers','receivers','accountants'] as $key) {
      $tmp=[];
      foreach(b2bArray($people[$key]??[],15) as $p)$tmp[]=b2bPerson(b2bObj($p));
      if($key==='purchasers')$purchasers=$tmp;
      elseif($key==='receivers')$receivers=$tmp;
      else $accountants=$tmp;
    }
    $out=[
       'account_type'=>$type,'intake_version'=>2,
       'legal'=>[
           'company'=>$company, 'registration'=>$registration,
           'sector'=>$sector,'activity_other'=>b2bText($legal['activity_other']??'',120),
           'issue_date'=>b2bOptionalDate($legal['issue_date']??''),
           'issue_region'=>b2bText($legal['issue_region']??'',120),
           'civil_number'=>b2bText($legal['civil_number']??'',80),
           'expiry_date'=>b2bOptionalDate($legal['expiry_date']??''),
           'vat'=>$vat,'company_phone'=>b2bContactPhone($legal['company_phone']??'',true),
           'company_email'=>b2bContactEmail($legal['company_email']??'',true),
       ],
       'owner'=>[
           'name'=>$name,'phone'=>$phone,'email'=>$email,
           'identity_number'=>b2bText($owner['identity_number']??'',80),
       ],
       'applicant'=>$applicant,
       'location'=>[
           'city'=>$city,'address'=>$address,
           'street'=>b2bText($location['street']??'',120),
           'postal_code'=>$postal,'building_number'=>$building,
           'unified_national_number'=>b2bText($location['unified_national_number']??'',80),
           'latitude'=>b2bCoordinate($location['latitude']??'',true),
           'longitude'=>b2bCoordinate($location['longitude']??'',false),
           'branches'=>$branchItems
       ],
       'purchasing'=>[
           'categories'=>$categories,
           'estimated_value'=>$type==='credit'?b2bMoney($purchasing['estimated_value']??''):b2bText($purchasing['estimated_value']??'',70),
           'requested_credit_limit'=>$type==='credit'?b2bMoney($purchasing['requested_credit_limit']??''):b2bText($purchasing['requested_credit_limit']??'',70),
           'requested_credit_days'=>$type==='credit'?(int)$creditDays:null,
           'notes'=>b2bText($purchasing['notes']??'',1300),
       ],
       'people'=>[
           'account_holder'=>b2bPerson(b2bObj($people['account_holder']??[])),
           'purchasers'=>$purchasers,'receivers'=>$receivers,'accountants'=>$accountants,
       ]
    ];
    if($type==='credit'){
      requireThat($out['legal']['issue_date']!=='' && $out['legal']['issue_region']!=='' && $out['legal']['civil_number']!=='' && $out['legal']['expiry_date']!=='','missing_credit_legal');
      requireThat($out['owner']['identity_number']!=='' && $out['location']['postal_code']!=='' && $out['location']['unified_national_number']!=='','missing_credit_details');
      requireThat(count($out['purchasing']['categories'])>0 && $out['purchasing']['estimated_value']!=='' && $out['purchasing']['requested_credit_limit']!=='','missing_purchase_details');
      requireThat(count($purchasers)>0 && count($receivers)>0 && count($accountants)>0,'missing_authorized_people');
      foreach(array_merge([$out['people']['account_holder']],$purchasers,$receivers,$accountants) as $person){
          requireThat($person['name']!=='' && $person['nationality']!=='' && $person['identity_number']!=='' && $person['phone']!=='' && $person['email']!=='','missing_authorized_people');
      }
    }
    return $out;
}
function b2bRole(array $db):string {
    $u=auth($db);
    if($u['role']==='admin')return 'admin';
    return (string)($db['b2b_staff_roles'][$u['id']]??'');
}
function b2bStaff(array $db,array $allowed=['admin','reviewer','accountant']):array {
    $u=auth($db);requireThat(in_array(b2bRole($db),$allowed,true),'forbidden',403);
    return $u;
}
function b2bGetMine(array $db):?array {
    $u=auth($db,['customer']);$id=$db['b2b_application_by_user'][$u['id']]??null;
    return $id?($db['b2b_applications'][$id]??null):null;
}
function b2bRecord(array $db,string $id):array {
    $r=$db['b2b_applications'][$id]??null;requireThat(is_array($r),'not_found',404);return $r;
}
function b2bAudit(array &$db,string $appId,string $actor,string $action,array $detail=[]):void {
    $entry=['at'=>gmdate(DATE_ATOM),'actor'=>$actor,'action'=>$action,'detail'=>$detail];
    $db['b2b_applications'][$appId]['history'][]=$entry;
    $db['b2b_applications'][$appId]['updated_at']=$entry['at'];
    audit($db,$actor,'b2b_'.$action,['application'=>$appId]+$detail);
}
function b2bRateLimit(array &$db,string $action,int $limit=15):void {
    $key='b2b-'.hash('sha256',($_SERVER['REMOTE_ADDR']??'').'|'.$action);
    $now=time();$row=$db['attempts'][$key]??['start'=>$now,'count'=>0];
    if($now-$row['start']>900)$row=['start'=>$now,'count'=>0];
    requireThat($row['count']<$limit,'rate_limited',429);
    $row['count']++;$db['attempts'][$key]=$row;
}
function b2bQueueNotification(array &$db,string $appId,string $event,string $text,?array $staff=null):void {
    $app=$db['b2b_applications'][$appId];
    if($appId==='B2BA-9FC5D868E036'||!empty($app['qa_tag']))return;
    $contact=$staff??$app['data']['owner'];
    $db['b2b_notifications'][]=[
      'id'=>uid('MSG'),'application'=>$appId,'event'=>$event,
      'staff_id'=>$staff['id']??null,
      'recipient'=>$contact['email']??'','subject'=>'Roma B2B: '.$event,
      'phone'=>$contact['phone']??'','channels'=>$event==='new_approval'?['whatsapp']:['email','whatsapp'],
      'locale'=>$staff===null?($app['locale']??'ar'):($staff['locale']??'ar'),
      'terms'=>$event==='waiting_customer'?array_intersect_key($app['offer']??[],array_flip(['credit_limit','credit_days'])):[],
      'message'=>$text,'status'=>'queued','created_at'=>gmdate(DATE_ATOM)
    ];
}
function b2bSummary(array $r):array {
    return [
      'id'=>$r['id'],'user_id'=>$r['user_id'],'company'=>$r['data']['legal']['company'],
      'contact'=>$r['data']['owner']['name'],'email'=>$r['data']['owner']['email'],
      'type'=>$r['account_type'],'status'=>$r['status'],
      'created_at'=>$r['created_at'],'updated_at'=>$r['updated_at'],
      'documents_count'=>count($r['documents']??[]),
      'customer_code'=>$r['accounting']['customer_code']??null,
      'approved_credit_limit'=>$r['approved_credit_limit']??null,
    ];
}
function b2bHandleStart(array &$db,array $in):array {
    b2bRateLimit($db,'start',8);
    requireThat(($in['consent']??false)===true,'consent_required');
    $raw=b2bObj($in['application']??[]);
    $locale=in_array($in['locale']??null,['ar','en','ur'],true)?$in['locale']:'ar';
    $u=user($db);$newAccount=false;
    $existingId=$u?($db['b2b_application_by_user'][$u['id']]??null):null;
    $existing=$existingId?b2bRecord($db,$existingId):null;
    $sectionEdit=$existing && !empty($existing['section_review']) && $existing['status']==='changes_requested';
    if($sectionEdit){
       $raw['account_type']=$existing['account_type'];
       foreach($existing['section_review'] as $section=>$review){
          if($review['status']!=='changes_requested')$raw[$section]=$existing['data'][$section];
       }
       if(($existing['section_review']['owner']['status']??'')!=='changes_requested'){
          $raw['owner']['email_confirmation']=$raw['owner']['email'];
          $raw['applicant']=$existing['data']['applicant']??null;
       }
    }
    $data=b2bSanitizeApplication($raw);
    $rehearsal=null;
    if(!$u&&$data['owner']['email']==='roma-launch-rehearsal@example.invalid'){
       $rehearsal=$db['b2b_launch_invitation']??null;
       $ticket=b2bValue($in['rehearsal_invitation']??'',72,true);
       requireThat(is_array($rehearsal)&&$rehearsal['expires']>=time()
           &&hash_equals($rehearsal['digest'],hash('sha256',$ticket))
           &&romaBirdPhone($data['owner']['phone'])===$rehearsal['phone'],'forbidden',403);
       foreach($db['users'] as $existingUser){
          requireThat(romaBirdPhone((string)($existingUser['phone']??''))!==$rehearsal['phone'],'staff_phone_exists',409);
       }
    }
    if(!$u){
       $password=b2bValue($in['password']??'',72,true);
       requireThat(strlen($password)>=12,'password_too_short');
       perform($db,'register',[
          'name'=>$data['owner']['name'],'company'=>$data['legal']['company'],
          'email'=>$data['owner']['email'],'phone'=>$data['owner']['phone'],
          'city'=>$data['location']['city'],'address'=>$data['location']['address'],
          'registration'=>$data['legal']['registration'],'vat'=>$data['legal']['vat'],
          'sector'=>$data['legal']['sector'],'password'=>$password,'consent'=>true
       ]);
       $u=user($db);$newAccount=true;
       if($u!==null)$db['users'][$u['id']]['b2b_recovery_phone']=romaBirdPhone((string)($u['phone']??''));
    }
    requireThat($u!==null && $u['role']==='customer','forbidden',403);
    requireThat($u['status']!=='rejected' && $u['status']!=='suspended','account_not_eligible',403);
    requireThat(strtolower($u['email'])===$data['owner']['email'],'account_email_mismatch');
    $existingId=$db['b2b_application_by_user'][$u['id']]??null;
    if($existingId){
       $record=b2bRecord($db,$existingId);
       requireThat(in_array($record['status'],['draft_documents','changes_requested'],true),'application_already_submitted',409);
       $db['b2b_applications'][$existingId]['data']=$data;
       $db['b2b_applications'][$existingId]['account_type']=$data['account_type'];
       if(!$sectionEdit){
          $db['b2b_applications'][$existingId]['status']='draft_documents';
          if(!empty($record['section_review']) && $record['account_type']!==$data['account_type']){
             $db['b2b_applications'][$existingId]['section_review']=b2bNewSections($data['account_type']);
          }
       }
       else foreach($record['section_review'] as $section=>$review){
          $changed=($record['data'][$section]??null)!==($data[$section]??null)
            || ($section==='owner' && ($record['data']['applicant']??null)!==$data['applicant']);
          if($review['status']==='changes_requested' && $changed)$db['b2b_applications'][$existingId]['section_review'][$section]['updated']=true;
       }
       b2bAudit($db,$existingId,$u['id'],'application_edited');
       return ['ok'=>true,'application'=>b2bSummary($db['b2b_applications'][$existingId]),'new_account'=>$newAccount];
    }
    $appId=uid('B2BA');
    $db['b2b_applications'][$appId]=[
      'id'=>$appId,'user_id'=>$u['id'],'account_type'=>$data['account_type'],
      'locale'=>$locale,
      'data'=>$data,'documents'=>[],'status'=>'draft_documents',
      'review_note'=>'','history'=>[], 'accounting'=>[],
      'section_review'=>b2bNewSections($data['account_type']),
      'created_at'=>gmdate(DATE_ATOM),'updated_at'=>gmdate(DATE_ATOM)
    ];
    $db['b2b_application_by_user'][$u['id']]=$appId;
    if($rehearsal!==null){
       $db['b2b_applications'][$appId]['qa_tag']='launch_rehearsal';
       $db['b2b_applications'][$appId]['qa_reviewer']=$rehearsal['reviewer'];
       unset($db['b2b_launch_invitation']);
    }
    b2bAudit($db,$appId,$u['id'],'draft_created',['type'=>$data['account_type']]);
    return ['ok'=>true,'application'=>b2bSummary($db['b2b_applications'][$appId]),'new_account'=>$newAccount];
}
function b2bValidateFile(array $file,string $slot,bool $reference=false):array {
    requireThat(($file['error']??UPLOAD_ERR_NO_FILE)===UPLOAD_ERR_OK,'upload_failed',422);
    $size=(int)($file['size']??0);
    requireThat($size>32 && $size<=5242880,'file_too_large',413);
    $tmp=(string)($file['tmp_name']??'');
    requireThat(is_uploaded_file($tmp),'invalid_file');
    $data=file_get_contents($tmp);
    requireThat(is_string($data)&&strlen($data)===$size,'invalid_file');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->buffer($data);
    $name=(string)($file['name']??'');
    if($mime==='application/pdf'&&str_starts_with($data,'%PDF-')&&preg_match('/\.pdf$/iD',$name)===1){
      return ['bytes'=>$data,'mime'=>'application/pdf'];
    }
    $photoSlots=['store_sign','store_inside_1','store_inside_2','store_outside'];
    requireThat($reference||in_array($slot,$photoSlots,true),'invalid_file',422);
    $formats=[
      'image/jpeg'=>['jpg','jpeg'],
      'image/png'=>['png'],
      'image/webp'=>['webp'],
      'image/gif'=>['gif'],
      'image/heic'=>['heic'],
      'image/heif'=>['heif','heic']
    ];
    if(in_array($mime,['image/heic','image/heif','application/octet-stream'],true)
       && substr($data,4,4)==='ftyp'
       && in_array(substr($data,8,4),['heic','heix','hevc','hevx','mif1','msf1','heif'],true)
       && preg_match('/\.(heic|heif)$/iD',$name)===1){
       return ['bytes'=>$data,'mime'=>str_ends_with(strtolower($name),'.heif')?'image/heif':'image/heic'];
    }
    requireThat(isset($formats[$mime]),'invalid_file',422);
    $ext=strtolower((string)pathinfo($name,PATHINFO_EXTENSION));
    requireThat(in_array($ext,$formats[$mime],true),'invalid_file',422);
    $dimensions=@getimagesizefromstring($data);
    requireThat($dimensions!==false&&$dimensions[0]>0&&$dimensions[1]>0
      &&$dimensions[0]<=8000&&$dimensions[1]<=8000
      &&$dimensions[0]*$dimensions[1]<=24000000,'invalid_file',422);
    return ['bytes'=>$data,'mime'=>$mime];
}
function b2bDocSlot(string $slot):bool {
    $fixed=[
      'commercial_register','civil_register','municipal_license','national_address',
      'vat_registration','chamber_certificate','owner_identity','owner_authorization',
      'store_sign','store_inside_1','store_inside_2','store_outside',
      'signed_agreement','electronic_promissory_note','additional_document'
    ];
    return in_array($slot,$fixed,true) || preg_match('/^(account_holder|purchaser|receiver|accountant)_identity_(?:[0-9]|1[0-4])$/D',$slot)===1;
}
function b2bNewSections(string $type):array {
    $sections=['legal','owner','location'];
    if($type==='credit')array_push($sections,'purchasing','people');
    return array_fill_keys($sections,['status'=>'pending','note'=>'','updated'=>false]);
}
function b2bDocumentSection(string $slot):string {
    if($slot==='owner_identity')return 'owner';
    if(str_starts_with($slot,'store_'))return 'location';
    if(preg_match('/^(account_holder|purchaser|receiver|accountant)_identity_/', $slot))return 'people';
    return 'legal';
}
function b2bUploadTarget(array $db,string $slot):array {
    $u=auth($db,['customer']);$id=$db['b2b_application_by_user'][$u['id']]??'';
    $record=b2bRecord($db,$id);
    requireThat(in_array($record['status'],['draft_documents','changes_requested','approved_pending_signature'],true),'upload_closed',409);
    requireThat(b2bDocSlot($slot),'invalid_document_slot');
    $section=b2bDocumentSection($slot);
    if(!empty($record['section_review'])&&$record['status']==='changes_requested'){
       requireThat(($record['section_review'][$section]['status']??'')==='changes_requested','section_locked',409);
    }
    if($record['status']==='approved_pending_signature')requireThat(in_array($slot,['signed_agreement','electronic_promissory_note'],true),'upload_closed',409);
    if($slot==='electronic_promissory_note')requireThat($record['account_type']==='credit' && $record['status']==='approved_pending_signature','upload_closed',409);
    requireThat(count($record['documents'])<32||isset($record['documents'][$slot]),'too_many_documents');
    return [$u,$id,$record,$section];
}
function b2bHandleUpload(array &$db,string $slot,string $name,array $validated,array $review,array $target):array {
    [$u,$id,$record,$section]=b2bUploadTarget($db,$slot);
    requireThat([$id,$record['documents'][$slot]['id']??null]===$target,'document_changed',409);
    $docId=saveDocument($db,$validated,$u['id'],'b2b_'.$slot);
    $db['b2b_applications'][$id]['documents'][$slot]=[
      'id'=>$docId,'mime'=>$validated['mime'],'name'=>$name,'uploaded_at'=>gmdate(DATE_ATOM),'review'=>$review
    ];
    if(!empty($record['section_review'])&&$record['status']==='changes_requested'){
       $db['b2b_applications'][$id]['section_review'][$section]['updated']=true;
    }
    b2bAudit($db,$id,$u['id'],'document_uploaded',['slot'=>$slot]);
    return ['ok'=>true,'slot'=>$slot,'document'=>$docId,'review'=>array_diff_key($review,['provider'=>1,'model'=>1])];
}
function b2bSubmit(array &$db):array {
    $u=auth($db,['customer']);$id=$db['b2b_application_by_user'][$u['id']]??'';
    $record=b2bRecord($db,$id);requireThat(in_array($record['status'],['draft_documents','changes_requested'],true),'invalid_transition',409);
    $required=['commercial_register','vat_registration','municipal_license','national_address','store_sign'];
    if(($record['data']['intake_version']??0)>=2)array_push($required,'civil_register','owner_authorization');
    if($record['account_type']==='credit')$required[]='owner_identity';
    foreach($required as $slot){
      requireThat(isset($record['documents'][$slot]),'missing_required_documents');
      $mime=(string)($record['documents'][$slot]['mime']??'');
      if($slot==='store_sign')requireThat(in_array($mime,['application/pdf','image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif'],true),'invalid_file');
      else requireThat($mime==='application/pdf','invalid_file');
    }
    foreach($record['documents'] as $document){
       requireThat(($document['review']['status']??'')!=='rejected','document_screening_failed',409);
    }
    foreach($record['section_review']??[] as $section=>$review){
       if($review['status']!=='changes_requested')continue;
       requireThat(!empty($review['updated']),'revision_required',409);
       $db['b2b_applications'][$id]['section_review'][$section]['status']='pending';
       $db['b2b_applications'][$id]['section_review'][$section]['updated']=false;
    }
    $db['b2b_applications'][$id]['status']='submitted';
    $db['b2b_applications'][$id]['review_note']='';
    b2bAudit($db,$id,$u['id'],'application_submitted');
    b2bQueueNotification($db,$id,'application_received','تم استلام طلب حساب الأعمال بنجاح، وهو قيد المراجعة.');
    $route=romaIntegrationSettings()['workflow']['whatsapp']??[];
    $target=$route['approval_alert']??[];
    $approver=$db['users'][$target['user_id']??'']??null;
    if(romaApprovalAlertStart($route)!==null&&($approver['role']??'')==='admin'&&($approver['status']??'')==='approved'){
       b2bQueueNotification($db,$id,'new_approval','عندك طلب اعتماد جديد.',array_replace($approver,['phone'=>$target['phone']]));
    }
    return ['ok'=>true,'application'=>b2bSummary($db['b2b_applications'][$id])];
}
function b2bDecision(array &$db,array $in):array {
    $u=b2bStaff($db,['admin','reviewer','accountant']);
    $role=b2bRole($db);
    $id=b2bValue($in['id']??'',100,true);
    $record=b2bRecord($db,$id);
    requireThat(empty($record['approval_link_test']),'forbidden',403);
    requireThat(b2bCanViewApplication($db,$record,$u),'forbidden',403);
    $decision=b2bValue($in['decision']??'',50,true);
    if(!empty($record['section_review']))return b2bSectionDecision($db,$record,$u,$decision,$in);
    if(isset($db['b2b_staff_access'][$u['id']])){
       requireThat(b2bHasStaffRight($db,$u,$decision==='activate'?'accounting':'review'),'forbidden',403);
    }
    $reason=b2bText($in['reason']??'',1500);
    $status=$record['status'];
    $next='';
    if(in_array($decision,['begin_review','request_changes','reject','approve'],true)){
       requireThat(in_array($role,['admin','reviewer'],true),'forbidden',403);
       if($decision==='begin_review'){requireThat($status==='submitted','invalid_transition');$next='under_review';}
       if($decision==='request_changes'){requireThat(in_array($status,['submitted','under_review','signed_submitted'],true),'invalid_transition');requireThat(mb_strlen($reason,'UTF-8')>=8,'reason_required');$next='changes_requested';}
       if($decision==='reject'){requireThat(in_array($status,['submitted','under_review','signed_submitted'],true),'invalid_transition');requireThat(mb_strlen($reason,'UTF-8')>=8,'reason_required');$next='rejected';}
       if($decision==='approve'){requireThat(in_array($status,['submitted','under_review'],true),'invalid_transition');
          if($record['account_type']==='credit'){
             requireThat(isset($in['approved_credit_limit']) && (string)$in['approved_credit_limit']!=='','approved_credit_limit_required');
             $limit=b2bMoney($in['approved_credit_limit']);
             $db['b2b_applications'][$id]['approved_credit_limit']=$limit;
          }
          $next=$record['account_type']==='credit'?'approved_pending_signature':'accounting_pending';
       }
    }elseif($decision==='send_to_accounting'){
       requireThat(in_array($role,['admin','reviewer'],true),'forbidden',403);
       requireThat($status==='signed_submitted','invalid_transition');
       requireThat(isset($record['documents']['electronic_promissory_note']),'promissory_note_required');
       requireThat(($record['documents']['electronic_promissory_note']['mime']??'')==='application/pdf','invalid_file');
       requireThat(($in['promissory_verified']??false)===true,'promissory_verification_required');
       $approved=(string)($record['approved_credit_limit']??'');
       requireThat($approved!=='','approved_credit_limit_required');
       requireThat(isset($in['promissory_amount'])&&$in['promissory_amount']!=='','promissory_amount_required');
       requireThat((int)round((float)b2bMoney($in['promissory_amount'])*100)===(int)round((float)$approved*100),'promissory_limit_mismatch');
       $db['b2b_applications'][$id]['promissory_verified_at']=gmdate(DATE_ATOM);
       $db['b2b_applications'][$id]['promissory_verified_by']=$u['id'];
       $next='accounting_pending';
    }elseif($decision==='activate'){
       requireThat(in_array($role,['admin','accountant'],true),'forbidden',403);
       requireThat($status==='accounting_pending','invalid_transition');
       $account=b2bObj($in['accounting']??[]);
       $code=b2bValue($account['customer_code']??'',100,true);
       foreach($db['b2b_applications']??[] as $existing){
         if(($existing['id']??'')!==$id && ($existing['status']??'')==='active' && ($existing['accounting']['customer_code']??null)===$code)throw new AppError('duplicate_customer_code',409);
       }
       if($record['account_type']==='credit'){
         requireThat(!empty($record['approved_credit_limit']) && isset($record['documents']['electronic_promissory_note']) && !empty($record['promissory_verified_at']),'promissory_verification_required');
       }
       $representative=b2bValue($account['representative']??'',150,true);
       $supplier=b2bText($account['supplier']??'',150);
       $notes=b2bText($account['notes']??'',1000);
       $db['b2b_applications'][$id]['accounting']=['customer_code'=>$code,'representative'=>$representative,'supplier'=>$supplier,'notes'=>$notes];
       $indexed=[];
       foreach($db['b2b_applications'][$id]['documents'] as $slot=>$entry){
          $docId=(string)($entry['id']??'');
          if($docId==='' || !isset($db['documents'][$docId]))continue;
          $db['documents'][$docId]['customer_code']=$code;
          $db['b2b_applications'][$id]['documents'][$slot]['customer_code']=$code;
          $indexed[$slot]=$docId;
       }
       $db['b2b_customer_document_index'][$code]=['application'=>$id,'user_id'=>$record['user_id'],'documents'=>$indexed,'linked_at'=>gmdate(DATE_ATOM)];
       $next='active';
       $db['users'][$record['user_id']]['status']='approved';
       $db['users'][$record['user_id']]['decision_at']=now();
    }else throw new AppError('invalid_action',422);
    $db['b2b_applications'][$id]['status']=$next;
    $db['b2b_applications'][$id]['review_note']=$reason;
    if($next==='rejected'){
       $db['users'][$record['user_id']]['status']='rejected';
       $db['users'][$record['user_id']]['decision_note']=$reason;
    }
    b2bAudit($db,$id,$u['id'],$decision,['status'=>$next,'reason'=>$reason]);
    b2bQueueNotification($db,$id,$decision,'تم تحديث طلب حساب الأعمال. يمكنك تسجيل الدخول لمتابعة حالته وملاحظات المراجعة.');
    return ['ok'=>true,'application'=>b2bSummary($db['b2b_applications'][$id])];
}
function b2bSectionDecision(array &$db,array $record,array $administrator,string $decision,array $in):array {
    requireThat($administrator['role']==='admin','forbidden',403);
    $id=$record['id'];
    $application=&$db['b2b_applications'][$id];
    $state=$record['status'];
    $note=b2bText($in['reason']??'',1500);
    requireThat(in_array($state,['submitted','under_review'],true),'invalid_transition',409);
    if($decision==='review_section'){
       $section=b2bValue($in['section']??'',20,true);
       requireThat(($record['section_review'][$section]['status']??'')==='pending','section_locked',409);
       $accepted=$in['accepted']??null;
       requireThat(is_bool($accepted),'invalid_input');
       requireThat($accepted||$note!=='','reason_required');
       if($accepted){
          foreach($record['documents'] as $slot=>$document){
             if(b2bDocumentSection($slot)===$section){
                requireThat(($document['review']['status']??'')!=='rejected','document_screening_failed',409);
             }
          }
       }
       $application['section_review'][$section]=['status'=>$accepted?'approved':'changes_requested','note'=>$note,'updated'=>false];
       $application['status']='under_review';
       b2bAudit($db,$id,$administrator['id'],'section_reviewed',['section'=>$section,'accepted'=>$accepted]);
       if($state==='submitted')b2bQueueNotification($db,$id,'under_review','طلب فتح حساب الأعمال قيد المراجعة.');
       return ['ok'=>true,'application'=>b2bSummary($application)];
    }
    if($decision==='begin_review'){
       requireThat($state==='submitted','invalid_transition',409);
       $next='under_review';
       $message='طلب فتح حساب الأعمال قيد المراجعة.';
    }elseif($decision==='request_changes'){
       $returned=array_filter($record['section_review'],fn($section)=>$section['status']==='changes_requested');
       requireThat($returned!==[],'reason_required');
       $next='changes_requested';
       $message='طلبك يحتاج مراجعتك. '.implode(' · ',array_column($returned,'note'));
    }elseif($decision==='reject'){
       requireThat($note!=='','reason_required');
       $next='rejected';
       $message='تم رفض طلبك. '.$note;
       $db['users'][$record['user_id']]['status']='rejected';
       $db['users'][$record['user_id']]['decision_note']=$note;
    }elseif($decision==='approve'){
       requireThat(array_unique(array_column($record['section_review'],'status'))===['approved'],'sections_unapproved',409);
       foreach($record['documents'] as $document){
          requireThat(($document['review']['status']??'')!=='rejected','document_screening_failed',409);
       }
       $next='active';
       $message='تم قبول طلب فتح حساب الأعمال.';
       if($record['account_type']==='credit'){
          $days=b2bText($in['approved_credit_days']??'',2);
          requireThat(in_array($days,['30','45','60','90'],true),'invalid_credit_days');
          $limit=b2bMoney($in['approved_credit_limit']??'');
          $application['offer']=[
            'credit_limit'=>number_format((float)$limit,2,'.',''),'credit_days'=>(int)$days,
            'version'=>uid('OFFER'),'reviewer_id'=>$administrator['id'],'issued_at'=>gmdate(DATE_ATOM)
          ];
          $request=$record['data']['purchasing'];
          $changed=(int)$days!==(int)$request['requested_credit_days']
             || (int)round((float)$limit*100)!==(int)round((float)$request['requested_credit_limit']*100);
          if($changed){
             $next='waiting_customer';
             $message='طلبك في انتظار ردك. الحد الائتماني الجديد '.$application['offer']['credit_limit'].' ر.س، ومدة السداد '.$days.' يومًا. راجع صفحة الطلب للموافقة.';
          }else{
             $application['approved_credit_limit']=$application['offer']['credit_limit'];
             $application['approved_credit_days']=(int)$days;
          }
       }
       if($next==='active'){
          $db['users'][$record['user_id']]['status']='approved';
          $db['users'][$record['user_id']]['decision_at']=now();
       }
    }else throw new AppError('invalid_action',422);
    $application['status']=$next;
    $application['review_note']=$note;
    b2bAudit($db,$id,$administrator['id'],$decision,['status'=>$next,'reason'=>$note]);
    b2bQueueNotification($db,$id,$next,$message);
    return ['ok'=>true,'application'=>b2bSummary($application)];
}
function b2bAcceptOffer(array &$db,array $in):array {
    $user=auth($db,['customer']);
    $id=$db['b2b_application_by_user'][$user['id']]??'';
    $record=b2bRecord($db,$id);
    $offer=$record['offer']??[];
    $version=b2bValue($in['version']??'',100,true);
    if($record['status']==='active'&&($record['consent']['version']??'')===$version){
       return ['ok'=>true,'application'=>b2bSummary($record)];
    }
    requireThat($record['status']==='waiting_customer'&&($offer['version']??'')===$version,'invalid_transition',409);
    $application=&$db['b2b_applications'][$id];
    $application['consent']=['at'=>gmdate(DATE_ATOM),'version'=>$version,'credit_limit'=>$offer['credit_limit'],'credit_days'=>$offer['credit_days']];
    $application['approved_credit_limit']=$offer['credit_limit'];
    $application['approved_credit_days']=$offer['credit_days'];
    $application['status']='active';
    $db['users'][$user['id']]['status']='approved';
    $db['users'][$user['id']]['decision_at']=now();
    b2bAudit($db,$id,$user['id'],'offer_accepted',$application['consent']);
    b2bQueueNotification($db,$id,'active','تم قبول الشروط وتفعيل حساب الأعمال.');
    $reviewer=$db['users'][$offer['reviewer_id']]??null;
    if($reviewer)b2bQueueNotification($db,$id,'offer_accepted','وافق العميل على شروط الطلب.',$reviewer);
    return ['ok'=>true,'application'=>b2bSummary($application)];
}
function b2bFollowUp(array &$db,array $in,string $action):array {
    $actor=b2bStaff($db);
    $id=b2bValue($in['id']??'',100,true);
    $app=b2bRecord($db,$id);
    requireThat(!empty($app['section_review'])&&$app['status']==='active','invalid_transition',409);
    $record=&$db['b2b_applications'][$id];
    $right=match($action){
       'assign_application'=>'assign','set_customer_code'=>'accounting','customer_message'=>'messages','internal_note'=>'notes',
       default=>''
    };
    requireThat($right!==''&&b2bHasStaffRight($db,$actor,$right),'forbidden',403);
    requireThat($action==='assign_application'?b2bCanViewApplication($db,$app,$actor):b2bCanFollowUp($db,$app,$actor),'forbidden',403);
    $at=gmdate(DATE_ATOM);
    if($action==='assign_application'){
       $login=strtolower(b2bValue($in['login']??$in['email']??'',200,true));
       $assignee=null;
       foreach($db['users'] as $candidate){
          if(in_array($login,[strtolower((string)($candidate['email']??'')),strtolower((string)($candidate['username']??''))],true)&&$candidate['role']==='rep'
             &&in_array($db['b2b_staff_roles'][$candidate['id']]??'',['reviewer','accountant'],true)
             &&!in_array($candidate['status']??'',['suspended','rejected'],true)
             &&b2bHasStaffRight($db,$candidate,'assigned')){
             $assignee=$candidate;break;
          }
       }
       requireThat($assignee!==null,'staff_user_not_found',404);
       $changed=($record['assignment']['user_id']??null)!==$assignee['id'];
       $record['assignment']=['user_id'=>$assignee['id'],'name'=>$assignee['name'],
          'email'=>$assignee['email']??'','login'=>$login,'at'=>$at];
       if($changed)b2bQueueNotification($db,$id,'assigned_to_staff','تم توجيه ملف الطلب إليك.',$assignee);
    }elseif($action==='set_customer_code'){
       $code=b2bValue($in['code']??'',100,true);
       foreach($db['b2b_applications'] as $existing){
          requireThat($existing['id']===$id||($existing['accounting']['customer_code']??null)!==$code,'duplicate_customer_code',409);
       }
       $previous=$record['accounting']['customer_code']??'';
       if($previous!==''&&$previous!==$code)unset($db['b2b_customer_document_index'][$previous]);
       $record['accounting']['customer_code']=$code;
       $indexed=[];
       foreach($record['documents'] as $slot=>&$doc){
          $docId=$doc['id']??'';
          if($docId===''||!isset($db['documents'][$docId]))continue;
          $doc['customer_code']=$code;
          $db['documents'][$docId]['customer_code']=$code;
          $indexed[$slot]=$docId;
       }
       unset($doc);
       $db['b2b_customer_document_index'][$code]=['application'=>$id,'user_id'=>$app['user_id'],'documents'=>$indexed,'linked_at'=>$at];
    }elseif(in_array($action,['customer_message','internal_note'],true)){
       $message=b2bValue($in['text']??'',1500,true);
       $internal=$action==='internal_note';
       $record[$internal?'internal_notes':'customer_messages'][]=['at'=>$at,'actor'=>$actor['name'],'text'=>$message];
       if(!$internal)b2bQueueNotification($db,$id,'customer_message',$message);
    }else throw new AppError('invalid_action',422);
    b2bAudit($db,$id,$actor['id'],$action);
    return ['ok'=>true,'application'=>b2bSummary($record)];
}
function b2bVisibleApplication(array $record,bool $staff,bool $followUp):array {
    if(!$followUp){
       unset($record['internal_notes']);
       $record['history']=array_values(array_filter($record['history']??[],fn($entry)=>$entry['action']!=='internal_note'));
    }
    if(!$staff){
       unset($record['assignment'],$record['offer']['reviewer_id']);
       if(isset($record['accounting']))$record['accounting']=array_intersect_key($record['accounting'],['customer_code'=>1]);
       unset($record['promissory_verified_by']);
       $record['history']=array_values(array_map(
          static fn($entry)=>['at'=>$entry['at'],'action'=>$entry['action'],
             'detail'=>array_intersect_key($entry['detail']??[],['reason'=>1])],
          array_filter($record['history'],static fn($entry)=>!in_array($entry['action'],
             ['assign_application','set_customer_code','customer_message'],true))
       ));
       $record['demo']=in_array($record['qa_tag']??null,['customer_dashboard_preview','approval_flow_qa'],true);
       unset($record['qa_tag'],$record['qa_reviewer']);
       foreach($record['documents']??[] as $slot=>$document){
          unset($record['documents'][$slot]['review']['provider'],$record['documents'][$slot]['review']['model']);
       }
    }
    return $record;
}
function b2bCreateStaff(array &$db,array $input):array {
    $actor=auth($db,['admin']);
    $name=b2bValue($input['name']??'',150,true);
    $email=b2bContactEmail($input['email']??'',false);
    $username=strtolower(b2bValue($input['username']??'',60));
    requireThat(($email!==''||$username!=='')&&($username===''||preg_match('/^[a-z0-9][a-z0-9._-]{2,59}$/D',$username)),'staff_login_required',422);
    $department=b2bValue($input['department']??'',120);
    $password=b2bValue($input['password']??'',72);
    if($password==='')$password=bin2hex(random_bytes(24));
    requireThat(strlen($password)>=12,'password_too_short',422);
    $phone=b2bStaffPhone($input['phone']??'');
    $role=$input['role']??null;
    requireThat(in_array($role,['admin','reviewer','accountant','profile'],true),'invalid_input',422);
    foreach($db['users'] as $user){
        $existing=[strtolower($user['email']??''),strtolower($user['username']??'')];
        requireThat(($email===''||!in_array($email,$existing,true))&&($username===''||!in_array($username,$existing,true)),'staff_email_exists',409);
    }
    $id=uid('USR');
    $db['users'][$id]=['id'=>$id,'name'=>$name,'email'=>$email,'username'=>$username,'phone'=>$phone,'department'=>$department,
        'password'=>password_hash($password,PASSWORD_DEFAULT),'role'=>match($role){'admin'=>'admin','profile'=>'staff',default=>'rep'},
        'status'=>'approved','created_at'=>now(),'b2b_recovery_phone'=>$phone];
    if(in_array($role,['reviewer','accountant'],true))$db['b2b_staff_roles'][$id]=$role;
    audit($db,$actor['id'],'b2b_staff_created',['user'=>$id,'role'=>$role]);
    return ['ok'=>true];
}

function b2bStaffPhone(mixed $value):string {
    $raw=b2bValue($value,40,true);
    $phone=romaBirdPhone($raw);
    requireThat(str_starts_with($raw,'+')&&$phone!==null,'invalid_contact_phone',422);
    return $phone;
}

function b2bOwnStaffProfile(array $user):array {
    return ['ok'=>true,'name'=>$user['name'],'phone'=>$user['phone']??'','department'=>$user['department']??'',
        'email'=>$user['email']??'','username'=>$user['username']??''];
}

function b2bSaveOwnStaffProfile(array &$db,array $input):array {
    $user=auth($db,['admin','rep','staff']);
    $email=b2bContactEmail($input['email']??'',false);
    requireThat($email!==''||!empty($user['username']),'staff_login_required',422);
    foreach($db['users'] as $id=>$other){
        if($id===$user['id']||$email==='')continue;
        requireThat(!in_array($email,[strtolower($other['email']??''),strtolower($other['username']??'')],true),'staff_email_exists',409);
    }
    $profile=&$db['users'][$user['id']];
    $phone=b2bStaffPhone($input['phone']??'');
    if(romaBirdPhone((string)($profile['phone']??''))!==$phone)unset($profile['b2b_recovery_phone']);
    $profile['name']=b2bValue($input['name']??'',150,true);
    $profile['phone']=$phone;
    $profile['email']=$email;
    audit($db,$user['id'],'b2b_own_staff_profile_updated');
    return b2bOwnStaffProfile($profile);
}

function b2bSaveStaffPhone(array &$db,array $input):array {
    $actor=auth($db,['admin']);
    $login=strtolower(b2bValue($input['email']??'',200,true));
    $phone=b2bStaffPhone($input['phone']??'');
    foreach($db['users'] as $id=>$user){
        if(in_array($user['role'],['rep','admin','staff'],true)
            &&in_array($login,[strtolower($user['email']??''),strtolower($user['username']??'')],true)){
            $db['users'][$id]['phone']=$phone;
            $db['users'][$id]['b2b_recovery_phone']=$phone;
            audit($db,$actor['id'],'b2b_staff_phone_updated',['user'=>$id]);
            return ['ok'=>true];
        }
    }
    throw new AppError('staff_user_not_found',404);
}

function b2bAssignStaff(array &$db,array $in):array {
    $actor=auth($db,['admin']);
    $email=strtolower(b2bValue($in['email']??'',200,true));
    $role=b2bValue($in['role']??'',20,true);
    requireThat(in_array($role,['reviewer','accountant','none'],true),'invalid_input');
    $found=null;
    foreach($db['users'] as $u){if(strtolower((string)$u['email'])===$email){$found=$u;break;}}
    requireThat($found!==null && in_array($found['role'],['rep','admin'],true),'staff_user_not_found',404);
    requireThat($found['role']!=='admin','cannot_change_admin_role',403);
    if($role==='none'){
       unset($db['b2b_staff_roles'][$found['id']],$db['b2b_staff_access'][$found['id']]);
    }else{
       $db['b2b_staff_roles'][$found['id']]=$role;
       if(isset($in['access'])){
          $input=b2bObj($in['access']);
          $rights=b2bArray($input['rights']??[],7);
          $groups=b2bArray($input['groups']??[],3);
          foreach([...$rights,...$groups] as $value)requireThat(is_string($value),'invalid_input');
          requireThat(array_diff($rights,['queue','review','assigned','assign','accounting','messages','notes'])===[],'invalid_input');
          requireThat(array_diff($groups,['review','follow_up','accounting'])===[],'invalid_input');
          requireThat(!in_array('review',$rights,true)||in_array('queue',$rights,true),'queue_access_required');
          requireThat(!in_array('assign',$rights,true)||in_array('queue',$rights,true),'queue_access_required');
          requireThat(array_intersect($rights,['accounting','messages','notes'])===[]||in_array('assigned',$rights,true),'assigned_access_required');
          $db['b2b_staff_access'][$found['id']]=['rights'=>array_values(array_unique($rights)),'groups'=>array_values(array_unique($groups))];
       }
    }
    audit($db,$actor['id'],'b2b_staff_role_updated',['user'=>$found['id'],'role'=>$role]);
    return ['ok'=>true,'email'=>$email,'role'=>$role];
}
function b2bStaffList(array $db,bool $approvalsOnly=false):array {
    $actor=b2bStaff($db);
    $visible=array_filter($db['b2b_applications']??[],fn($app)=>empty($app['approval_link_test'])
        &&($app['qa_tag']??null)!=='customer_dashboard_preview'&&b2bCanViewApplication($db,$app,$actor));
    if($approvalsOnly)$visible=array_filter($visible,fn($app)=>in_array($app['status'],['submitted','under_review','signed_submitted','accounting_pending'],true));
    $records=array_map('b2bSummary',array_values($visible));
    usort($records,fn($a,$b)=>strcmp($b['updated_at'],$a['updated_at']));
    $routes=romaIntegrationSettings()['workflow']??[];
    $since=['whatsapp'=>romaNotificationStart($routes['whatsapp']??[]),'email'=>romaNotificationStart($routes['email']??[])];
    $queued=0;
    foreach($db['b2b_notifications']??[] as $notice){
        foreach($since as $channel=>$time){
            if($time!==null && romaNotificationEligible($db,$notice,$channel,$time)
                && in_array($notice[$channel]['status']??'queued',['queued','template_required'],true)){
                $queued++;
                break;
            }
        }
    }
    return ['ok'=>true,'applications'=>array_slice($records,0,500),'role'=>b2bRole($db),'access'=>b2bStaffAccess($db,$actor),'notifications_queued'=>$queued];
}
try{
  requireThat(PHP_VERSION_ID>=80200,'php_version',503);
  requireThat($secure||$dev,'https_required',426);
  if(isset($_SESSION['last_seen']) && time()-$_SESSION['last_seen']>3600){unset($_SESSION['uid'],$_SESSION['auth_version']);session_regenerate_id(true);}
  $_SESSION['last_seen']=time();
  $action=(string)($_GET['action']??'session');
  if($_SERVER['REQUEST_METHOD']==='GET'){
     if($action==='session'){
        $result=transaction(function($db) {
            $u=user($db);
            $settings=romaIntegrationSettings();
            return ['ok'=>true,'csrf'=>$_SESSION['csrf'],'authenticated'=>$u!==null,
             'user'=>$u?['name'=>$u['name'],'email'=>$u['email'],'role'=>$u['role'],'status'=>$u['status']]:null,
             'staff_role'=>$u?b2bRole($db):null,'whatsapp_login'=>romaBirdLoginEnabled($settings),
             'email_login'=>romaBirdLoginEnabled($settings,'email'),
             'version'=>'b2b-flow-1.2'];
        },false);
     }elseif($action==='my'){
        $result=transaction(function($db){$app=b2bGetMine($db);return ['ok'=>true,'application'=>$app?b2bVisibleApplication($app,false,false):null];},false);
     }elseif(in_array($action,['download','preview_file'],true)){
        $docId=b2bValue($_GET['doc']??'',120,true);
        $preview=$action==='preview_file';
        $applicationId=$preview?b2bValue($_GET['id']??'',100,true):null;
        $doc=transaction(function($db)use($docId,$applicationId,$preview){
           $u=auth($db);$allowed=false;
           $staff=in_array(b2bRole($db),['admin','reviewer','accountant'],true);
           if($preview)requireThat($staff,'forbidden',403);
           $applications=$preview?[b2bRecord($db,$applicationId)]:($db['b2b_applications']??[]);
           foreach($applications as $application){
              foreach($application['documents']??[] as $entry){
                 if(($entry['id']??'')!==$docId)continue;
                 $allowed=(!$preview&&$application['user_id']===$u['id']) || ($staff&&b2bCanViewApplication($db,$application,$u));
                 break 2;
              }
           }
           requireThat($allowed,'forbidden',403);
           $d=$db['documents'][$docId]??null;requireThat(is_array($d),'not_found',404);
           return $d;
        },false);
        session_write_close();
        $path=config()['dir'].'/'.$doc['id'].'.php';requireThat(is_file($path),'not_found',404);
        $bytes=decryptBytes((string)file_get_contents($path));
        if($preview){
           requireThat(in_array($doc['mime'],['application/pdf','image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif'],true),
               'document_review_format',422);
           ['mime'=>$mime,'bytes'=>$bytes]=romaDocumentBrowserFormat(['mime'=>$doc['mime'],'bytes'=>$bytes]);
           header('Content-Type: '.$mime);
           header('Content-Disposition: inline');
           echo $bytes;exit;
        }
        $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif','image/heic'=>'heic','image/heif'=>'heif','application/pdf'=>'pdf'][$doc['mime']]??'bin';
        header('Content-Type: '.$doc['mime']);
        header('Content-Disposition: attachment; filename="'.preg_replace('/[^A-Za-z0-9-]/','',$doc['id']).'.'.$ext.'"');
        echo $bytes;exit;
     }elseif($action==='document_policy'){
        transaction(fn($db)=>auth($db,['admin']),false);
        $result=romaDocumentPolicyResponse(romaIntegrationSettings());
     }elseif($action==='document_references'){
        $slot=b2bValue($_GET['slot']??'',90,true);
        $result=['ok'=>true,'references'=>romaDocumentReferences($slot)];
     }elseif($action==='delivery_settings'){
        transaction(fn($db)=>auth($db,['admin']),false);
        $result=romaDeliveryStatus(romaIntegrationSettings());
     }elseif($action==='staff_list'){
        $result=transaction(fn($db)=>b2bStaffList($db,($_GET['scope']??'')==='approvals'),false);
     }elseif($action==='own_staff_profile'){
        $result=transaction(fn($db)=>b2bOwnStaffProfile(auth($db,['admin','rep','staff'])),false);
     }elseif($action==='staff_departments'){
        $result=transaction(function($db){
           auth($db,['admin']);
           $departments=['المبيعات'=>[],'التسويق'=>[]];
           foreach($db['users'] as $person){
              if(!in_array($person['role'],['admin','rep','staff'],true)||empty($person['department']))continue;
              $department=trim($person['department']);
              $department=match(strtolower($department)){
                 'sales','قسم المبيعات','إدارة المبيعات'=>'المبيعات',
                 'marketing','قسم التسويق','إدارة التسويق'=>'التسويق',
                 default=>$department,
              };
              $departments[$department][]=['name'=>$person['name'],'username'=>$person['username']??''];
           }
           return ['ok'=>true,'departments'=>$departments];
        },false);
     }elseif($action==='staff_profile'){
        $result=transaction(function($db){
           auth($db,['admin']);
           $login=strtolower(b2bValue($_GET['email']??'',200,true));
           foreach($db['users']??[] as $person){
              if(!in_array($person['role'],['rep','admin','staff'],true)
                 ||!in_array($login,[strtolower($person['email']??''),strtolower($person['username']??'')],true))continue;
              $role=match($person['role']){
                 'admin'=>'admin','staff'=>'profile',default=>$db['b2b_staff_roles'][$person['id']]??'none',
              };
              return ['ok'=>true,'name'=>$person['name'],'phone'=>$person['phone']??'','role'=>$role,'access'=>b2bStaffAccess($db,$person)];
           }
           throw new AppError('staff_user_not_found',404);
        },false);
     }elseif($action==='approval_test_delivery'){
        $result=romaApprovalTestDelivery(b2bValue($_GET['id']??'',100,true));
     }elseif($action==='staff_detail'){
        $result=transaction(function($db){
           $actor=auth($db);
           $app=b2bRecord($db,b2bValue($_GET['id']??'',100,true));
           if(!empty($app['approval_link_test'])){
              requireThat($actor['role']==='admin'||($app['approval_test_recipient']??null)===$actor['id'],'forbidden',403);
              unset($app['approval_test_message'],$app['approval_test_recipient']);
              return ['ok'=>true,'application'=>$app,'can_follow_up'=>false];
           }
           b2bStaff($db);
           $canFollowUp=b2bCanFollowUp($db,$app,$actor);
           requireThat(b2bCanViewApplication($db,$app,$actor),'forbidden',403);
           return ['ok'=>true,'application'=>b2bVisibleApplication($app,true,$canFollowUp&&b2bHasStaffRight($db,$actor,'notes')),'can_follow_up'=>$canFollowUp];
        },false);
     }else throw new AppError('not_found',404);
  }elseif($_SERVER['REQUEST_METHOD']==='POST'){
     requireThat(hash_equals($_SESSION['csrf'],(string)($_SERVER['HTTP_X_CSRF_TOKEN']??'')),'csrf_failed',403);
     requireThat((int)($_SERVER['CONTENT_LENGTH']??0)<=20000000,'file_too_large',413);
     if($action==='document_preview'){
        $slot=$_POST['slot']??'';
        requireThat(($_POST['consent']??'')==='1'&&is_string($slot)&&romaDocumentFields($slot)!==[]
            &&is_array($_FILES['file']??null),'invalid_input',422);
        $file=b2bValidateFile($_FILES['file'],$slot);
        transaction(function(&$db){b2bRateLimit($db,'document_preview',20);});
        session_write_close();
        $review=romaDocumentReview($slot,$file,romaIntegrationSettings(),true);
        $result=['ok'=>true,'review'=>array_intersect_key($review,array_flip(['status','reason','fields']))];
     }elseif($action==='document_reference'){
        transaction(fn($db)=>auth($db,['admin']),false);
        $slot=b2bValue($_POST['slot']??'',90,true);
        $id=b2bValue($_POST['remove']??'',100);
        $upload=$_FILES['file']??null;
        requireThat(is_array($upload) ? $id==='' : $id!=='','invalid_input',422);
        $name=is_array($upload)?b2bValue($upload['name']??'',160,true):'';
        $file=is_array($upload)?romaDocumentBrowserFormat(b2bValidateFile($upload,$slot,true)):null;
        $result=romaChangeDocumentReference($slot,$file,$name,$id);
     }elseif($action==='document_test'){
        transaction(function(&$db){
           auth($db,['admin']);
           b2bRateLimit($db,'document_test',20);
        });
        $slot=$_POST['slot']??'';
        requireThat(is_string($slot)&&array_key_exists($slot,romaDocumentRules())&&is_array($_FILES['file']??null),'invalid_input',422);
        $rawPolicy=$_POST['policy']??null;
        requireThat(is_string($rawPolicy)&&strlen($rawPolicy)<=130000,'invalid_input',422);
        $testPolicy=json_decode($rawPolicy,true,20,JSON_THROW_ON_ERROR);
        requireThat(is_array($testPolicy),'invalid_input',422);
        $settings=romaIntegrationSettings();
        $settings['workflow']['documents']=romaDocumentPolicyInput($testPolicy,$settings);
        $file=b2bValidateFile($_FILES['file'],$slot);
        session_write_close();
        $result=['ok'=>true,'review'=>romaDocumentReview($slot,$file,$settings,true)];
     }elseif($action==='upload'){
        requireThat(isset($_FILES['file'])&&is_array($_FILES['file']),'invalid_file');
        $slot=b2bValue($_POST['slot']??'',90,true);
        $file=$_FILES['file'];
        $target=transaction(function(&$db)use($slot){
           b2bRateLimit($db,'upload',100);
           [,$id,$record]=b2bUploadTarget($db,$slot);
           return [$id,$record['documents'][$slot]['id']??null];
        });
        $name=b2bValue($file['name']??'document',160);
        $validated=b2bValidateFile($file,$slot);
        session_write_close();
        $review=romaDocumentReview($slot,$validated,romaIntegrationSettings());
        requireThat($review['status']==='accepted','document_'.$review['reason'],422);
        $result=transaction(fn(&$db)=>b2bHandleUpload($db,$slot,$name,$validated,$review,$target));
     }else{
        requireThat(str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'),'invalid_input');
        $raw=file_get_contents('php://input',false,null,0,700000);
        requireThat(is_string($raw)&&strlen($raw)<=650000,'invalid_input');
        $payload=json_decode($raw,true,40,JSON_THROW_ON_ERROR);
        requireThat(is_array($payload),'invalid_input');
        if($action==='start')$result=transaction(fn(&$db)=>b2bHandleStart($db,$payload));
        elseif($action==='prepare_launch_rehearsal')$result=transaction(function(&$db)use($payload){
           $actor=auth($db,['admin']);
           requireThat(strtolower($actor['username']??'')==='maher.muzin','forbidden',403);
           $phone=b2bStaffPhone($payload['phone']??'');
           if(($payload['mode']??null)==='probe_staff_phone'){
              $matches=array_values(array_filter($db['users'],static fn($person)=>romaBirdPhone((string)($person['phone']??''))===$phone));
              $account=count($matches)===1?$matches[0]:null;
              return ['ok'=>true,'unique'=>count($matches)===1,'count'=>count($matches),
                 'staff'=>$account!==null&&in_array($account['role'],['admin','rep','staff'],true),
                 'eligible'=>$account!==null&&romaBirdRecoveryPhone($account)===$phone];
           }
           foreach($db['users'] as $existingUser){
              requireThat(romaBirdPhone((string)($existingUser['phone']??''))!==$phone,'staff_phone_exists',409);
              requireThat(($existingUser['email']??'')!=='roma-launch-rehearsal@example.invalid','application_already_submitted',409);
           }
           $ticket=bin2hex(random_bytes(32));
           $db['b2b_launch_invitation']=['expires'=>time()+1800,'digest'=>hash('sha256',$ticket),'phone'=>$phone,'reviewer'=>$actor['id']];
           return ['ok'=>true,'ticket'=>$ticket];
        });
        elseif($action==='logout'){
           $_SESSION=[];
           session_regenerate_id(true);
           $result=['ok'=>true];
        }
        elseif($action==='otp_start')$result=romaBirdLoginStart($payload);
        elseif($action==='otp_verify')$result=romaBirdLoginVerify($payload);
        elseif($action==='recovery_start'){romaBirdRecoveryStart($payload);return;}
        elseif($action==='recovery_finish')$result=romaBirdRecoveryFinish($payload);
        elseif($action==='document_policy')$result=romaSaveDocumentPolicy($payload);
        elseif($action==='delivery_settings')$result=romaChangeDelivery($payload);
        elseif($action==='approval_alert')$result=romaChangeApprovalAlert($payload);
        elseif($action==='approval_alert_test')$result=romaTestApprovalAlert($payload);
        elseif($action==='submit')$result=transaction(fn(&$db)=>b2bSubmit($db));
        elseif($action==='decision')$result=transaction(fn(&$db)=>b2bDecision($db,$payload));
        elseif($action==='staff_assign')$result=transaction(fn(&$db)=>b2bAssignStaff($db,$payload));
        elseif($action==='staff_create')$result=transaction(fn(&$db)=>b2bCreateStaff($db,$payload));
        elseif($action==='staff_phone')$result=transaction(fn(&$db)=>b2bSaveStaffPhone($db,$payload));
        elseif($action==='own_staff_profile')$result=transaction(fn(&$db)=>b2bSaveOwnStaffProfile($db,$payload));
        elseif($action==='accept_offer')$result=transaction(fn(&$db)=>b2bAcceptOffer($db,$payload));
        elseif(in_array($action,['assign_application','set_customer_code','customer_message','internal_note'],true))
           $result=transaction(fn(&$db)=>b2bFollowUp($db,$payload,$action));
        elseif($action==='signed_submit')$result=transaction(function(&$db){
           $u=auth($db,['customer']);$id=$db['b2b_application_by_user'][$u['id']]??'';
           $app=b2bRecord($db,$id);
           requireThat($app['status']==='approved_pending_signature','invalid_transition');
           requireThat($app['account_type']==='credit','invalid_transition',409);
           requireThat(!empty($app['approved_credit_limit']),'approved_credit_limit_required');
           requireThat(isset($app['documents']['electronic_promissory_note']),'promissory_note_required');
           requireThat(($app['documents']['electronic_promissory_note']['mime']??'')==='application/pdf','invalid_file');
           $db['b2b_applications'][$id]['status']='signed_submitted';
           b2bAudit($db,$id,$u['id'],'signed_documents_submitted');
           b2bQueueNotification($db,$id,'signed_received','تم استلام المستندات الموقعة للمراجعة.');
           return ['ok'=>true,'application'=>b2bSummary($db['b2b_applications'][$id])];
        });
        else throw new AppError('not_found',404);
     }
  }else throw new AppError('method_not_allowed',405);
  echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
}catch(AppError $e){http_response_code($e->status);echo json_encode(['ok'=>false,'error'=>$e->key],JSON_UNESCAPED_UNICODE);}
catch(JsonException $e){http_response_code(422);echo json_encode(['ok'=>false,'error'=>'invalid_input']);}
catch(Throwable $e){error_log('Roma B2B workflow: '.$e->getMessage());http_response_code(500);echo json_encode(['ok'=>false,'error'=>'server_error']);}
