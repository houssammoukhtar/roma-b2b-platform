<?php
declare(strict_types=1);

function b2bApprovalFlowTestPdf(string $name):string {
    $stream="BT /F1 24 Tf 72 730 Td (ROMA B2B - SAMPLE DOCUMENT) Tj 0 -38 Td /F1 16 Tf ($name) Tj 0 -32 Td (Synthetic data for a dashboard demonstration.) Tj ET";
    $objects=[
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        '<< /Length '.strlen($stream)." >>\nstream\n".$stream."\nendstream",
    ];
    $pdf="%PDF-1.4\n";
    $xref="0000000000 65535 f \n";
    foreach($objects as $index=>$object){
        $xref.=sprintf("%010d 00000 n \n",strlen($pdf));
        $pdf.=($index+1)." 0 obj\n".$object."\nendobj\n";
    }
    return $pdf."xref\n0 6\n".$xref."trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n".strlen($pdf)."\n%%EOF\n";
}

function b2bApprovalFlowTest(array &$db,array $input):array {
    $actor=auth($db,['admin']);
    requireThat(strtolower($actor['username']??'')==='maher.muzin','forbidden',403);
    $email='roma-approval-flow-qa@example.invalid';
    foreach($db['users']??[] as $user){
        if(strtolower($user['email']??'')!==$email)continue;
        $id=$db['b2b_application_by_user'][$user['id']]??'';
        $app=$db['b2b_applications'][$id]??[];
        requireThat(($app['qa_tag']??'')==='approval_flow_qa'&&($app['qa_reviewer']??'')===$actor['id'],'forbidden',403);
        $queued=0;
        foreach($db['b2b_notifications']??[] as $notice){
            if(($notice['application']??null)===$id)$queued++;
        }
        return ['ok'=>true,'application_id'=>$id,'status'=>$app['status'],'queued_notifications'=>$queued,'email'=>$email];
    }
    requireThat(($input['mode']??'')==='create','not_found',404);
    $password=b2bValue($input['password']??'',72,true);
    requireThat(strlen($password)>=24&&strlen($password)<=72,'invalid_password',422);
    $now=gmdate(DATE_ATOM);
    $userId=uid('USR');
    $id=uid('B2BA');
    $company='شركة مسار الاعتماد التجريبية';
    $phone='+10000000000';
    $person=['name'=>'مسؤول تجريبي','nationality'=>'سعودي','identity_number'=>'0000000000','phone'=>$phone,'email'=>$email];
    $data=b2bSanitizeApplication([
        'account_type'=>'credit',
        'legal'=>['company'=>$company,'registration'=>'0000000000','vat'=>'000000000000003','sector'=>'hospitality',
            'issue_date'=>'2025-01-01','expiry_date'=>'2030-01-01','issue_region'=>'الرياض',
            'civil_number'=>'0000000000','company_phone'=>$phone,'company_email'=>$email],
        'owner'=>['name'=>'مالك تجريبي','phone'=>$phone,'email'=>$email,'email_confirmation'=>$email,'identity_number'=>'0000000000'],
        'location'=>['city'=>'الرياض','address'=>'عنوان تجريبي لأغراض الاختبار','street'=>'شارع تجريبي',
            'postal_code'=>'00000','building_number'=>'1000','unified_national_number'=>'0000000000'],
        'purchasing'=>['categories'=>['beverages','food'],'estimated_value'=>'12000','requested_credit_limit'=>'18000','requested_credit_days'=>45],
        'people'=>['account_holder'=>$person,'purchasers'=>[$person],'receivers'=>[$person],'accountants'=>[$person]],
    ]);
    $db['users'][$userId]=['id'=>$userId,'role'=>'customer','status'=>'pending','name'=>'مالك تجريبي',
        'company'=>$company,'email'=>$email,'phone'=>'','password'=>password_hash($password,PASSWORD_DEFAULT),'created_at'=>$now];
    $documents=[];
    $samples=['commercial_register'=>'Commercial register','civil_register'=>'Civil register',
        'vat_registration'=>'VAT certificate','municipal_license'=>'Municipal license','national_address'=>'National address',
        'store_sign'=>'Storefront sample','owner_authorization'=>'Owner authorization','owner_identity'=>'Owner identity'];
    foreach($samples as $slot=>$title){
        $docId=saveDocument($db,['bytes'=>b2bApprovalFlowTestPdf($title),'mime'=>'application/pdf'],$userId,'b2b_'.$slot);
        $documents[$slot]=['id'=>$docId,'mime'=>'application/pdf','name'=>str_replace(' ','-',$title).'-QA.pdf',
            'uploaded_at'=>$now,'review'=>['status'=>'accepted']];
    }
    $db['b2b_applications'][$id]=['id'=>$id,'user_id'=>$userId,'account_type'=>'credit','status'=>'submitted','locale'=>'ar',
        'qa_tag'=>'approval_flow_qa','qa_reviewer'=>$actor['id'],'data'=>$data,'documents'=>$documents,
        'accounting'=>[],'history'=>[],'section_review'=>b2bNewSections('credit'),
        'created_at'=>$now,'updated_at'=>$now];
    $db['b2b_application_by_user'][$userId]=$id;
    b2bAudit($db,$id,$actor['id'],'application_submitted');
    return ['ok'=>true,'application_id'=>$id,'status'=>'submitted','queued_notifications'=>0,'email'=>$email];
}
