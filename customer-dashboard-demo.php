<?php
declare(strict_types=1);

function b2bDashboardDemoPdf(string $name):string {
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

function b2bCreateDashboardDemo(array &$db,array $input):array {
    $actor=auth($db,['admin']);
    $email='roma-dashboard-demo@example.invalid';
    $password=b2bValue($input['password']??'',72,true);
    requireThat(strlen($password)>=24&&strlen($password)<=72,'invalid_password',422);
    foreach($db['users']??[] as $user){
        requireThat(strtolower($user['email']??'')!==$email,'demo_exists',409);
    }
    $userId=uid('USR');
    $id=uid('B2BA');
    $created=gmdate(DATE_ATOM,time()-86400);
    $updated=gmdate(DATE_ATOM);
    $company='شركة روافد الضيافة التجريبية';
    $owner='مالك تجريبي';
    // The application is active for this preview. The legacy commerce account stays pending.
    $db['users'][$userId]=['id'=>$userId,'role'=>'customer','status'=>'pending','name'=>$owner,
        'company'=>$company,'email'=>$email,'phone'=>'','password'=>password_hash($password,PASSWORD_DEFAULT),
        'created_at'=>$created];
    $documents=[];
    foreach(['commercial_register'=>'Commercial register','vat_registration'=>'VAT certificate',
        'national_address'=>'National address'] as $slot=>$title){
        $docId=saveDocument($db,['bytes'=>b2bDashboardDemoPdf($title),'mime'=>'application/pdf'],$userId,'b2b_'.$slot);
        $documents[$slot]=['id'=>$docId,'mime'=>'application/pdf','name'=>str_replace(' ','-',$title).'-DEMO.pdf',
            'uploaded_at'=>$created,'review'=>['status'=>'accepted']];
    }
    $db['b2b_applications'][$id]=[
        'id'=>$id,'user_id'=>$userId,'account_type'=>'credit','status'=>'active','locale'=>'ar',
        'qa_tag'=>'customer_dashboard_preview','created_at'=>$created,'updated_at'=>$updated,
        'data'=>['legal'=>['company'=>$company,'registration'=>'DEMO-CR-001'],'owner'=>['name'=>$owner,'email'=>$email,'phone'=>''],
            'location'=>['city'=>'الرياض'],'purchasing'=>['requested_credit_limit'=>'25000.00',
            'requested_credit_days'=>45,'estimated_value'=>'18000.00','categories'=>['عصائر ومشروبات','منتجات غذائية']]],
        'documents'=>$documents,'accounting'=>['customer_code'=>'DEMO-001','notes'=>'Internal dashboard fixture'],
        'section_review'=>array_fill_keys(array_keys(b2bNewSections('credit')),['status'=>'approved','note'=>'','updated'=>false]),
        'approved_credit_limit'=>'25000.00','approved_credit_days'=>45,'review_note'=>'',
        'history'=>[
            ['action'=>'application_submitted','at'=>$created,'actor'=>$userId,'detail'=>[]],
            ['action'=>'under_review','at'=>$created,'actor'=>$actor['id'],'detail'=>[]],
            ['action'=>'active','at'=>$updated,'actor'=>$actor['id'],'detail'=>[]],
        ],
        'customer_messages'=>[['actor'=>'فريق روما','at'=>$updated,'text'=>'تم تفعيل حساب الأعمال واعتماد حد ائتماني بقيمة 25,000 ر.س ومدة سداد 45 يومًا.']],
        'internal_notes'=>[['actor'=>'QA','at'=>$updated,'text'=>'Internal dashboard fixture']],
    ];
    $db['b2b_application_by_user'][$userId]=$id;
    audit($db,$actor['id'],'b2b_customer_dashboard_demo_created',['application'=>$id]);
    return ['ok'=>true,'application_id'=>$id,'email'=>$email];
}
