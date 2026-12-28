<?php
declare(strict_types=1);

function romaDocumentRules(): array
{
    return [
        'commercial_register' => 'Saudi commercial registration extract (السجل التجاري), with an entity and registration number.',
        'civil_register' => 'Civil registry record (السجل المدني).',
        'municipal_license' => 'Municipal business license (الرخصة البلدية or بلدي), with a license number.',
        'national_address' => 'National address certificate (العنوان الوطني), for example from SPL.',
        'vat_registration' => 'VAT registration certificate (شهادة التسجيل الضريبي), with a VAT number.',
        'chamber_certificate' => 'Chamber of commerce membership or certificate (شهادة الغرفة التجارية).',
        'owner_authorization' => 'A signed owner authorization naming a representative and authorizing business dealings, often titled تفويض.',
        'owner_identity' => 'Official personal identification, such as a national ID or residency card.',
        'representative_identity' => 'Official personal identification for the named role, such as a national ID or residency card.',
        'store_sign' => 'A clear storefront photograph with a business sign visible. It may be embedded in a PDF.',
        'store_outside' => 'A clear exterior photograph of the business premises.',
        'store_inside_1' => 'A clear interior photograph of the business premises.',
        'store_inside_2' => 'A clear interior photograph of the business premises.',
        'signed_agreement' => 'A legible signed business agreement.',
        'electronic_promissory_note' => 'An electronic promissory note (سند لأمر), such as an official Nafith export.',
        'additional_document' => 'A legible, substantive document relevant to a business application.',
    ];
}

function romaDocumentPolicy(array $settings): array
{
    $stored = $settings['workflow']['documents'] ?? [];
    return [
        'provider' => $stored['provider'] ?? 'openai',
        'model' => $stored['model'] ?? 'gpt-4.1-mini',
        'rules' => array_replace(romaDocumentRules(), $stored['rules'] ?? []),
        'examples' => $stored['examples'] ?? [],
    ];
}

function romaDocumentPolicyResponse(array $settings): array
{
    return [
        'ok' => true,
        'policy' => romaDocumentPolicy($settings),
        'configured' => [
            'openai' => !empty($settings['providers']['openai']['api_key']),
            'claude' => !empty($settings['providers']['claude']['api_key']),
        ],
    ];
}

function romaDocumentReferences(string $slot, bool $withFiles = false): array
{
    requireThat(isset(romaDocumentRules()[$slot]), 'invalid_input', 422);
    return transaction(function ($db) use ($slot, $withFiles) {
        if (!$withFiles) auth($db, ['admin']);
        $references = array_values($db['b2b_document_references'][$slot] ?? []);
        if ($withFiles) {
            foreach ($references as &$reference) {
                $path = config()['dir'] . '/' . $reference['id'] . '.php';
                $encrypted = is_readable($path) ? file_get_contents($path) : false;
                requireThat(is_string($encrypted), 'document_review_unavailable', 503);
                $reference['bytes'] = decryptBytes($encrypted);
            }
        }
        return $references;
    }, false);
}

function romaChangeDocumentReference(string $slot, ?array $file, string $name, string $id): array
{
    requireThat(isset(romaDocumentRules()[$slot]), 'invalid_input', 422);
    $result = transaction(function (&$db) use ($slot, $file, $name, $id) {
        $actor = auth($db, ['admin']);
        $references = $db['b2b_document_references'][$slot] ?? [];
        $removed = null;
        if ($file !== null) {
            requireThat(count($references) < 2, 'reference_limit', 409);
            $id = saveDocument($db, $file, $actor['id'], 'b2b_reference_'.$slot);
            $references[$id] = ['id'=>$id, 'name'=>$name, 'mime'=>$file['mime']];
            audit($db, $actor['id'], 'document_reference_added', ['slot'=>$slot, 'reference'=>$id]);
        } elseif (isset($references[$id])) {
            $removed = $references[$id]['id'];
            unset($references[$id], $db['documents'][$removed]);
            audit($db, $actor['id'], 'document_reference_removed', ['slot'=>$slot, 'reference'=>$removed]);
        }
        $db['b2b_document_references'][$slot] = $references;
        return ['references'=>array_values($references), 'removed'=>$removed];
    });
    if ($result['removed'] !== null) {
        $path = config()['dir'] . '/' . $result['removed'] . '.php';
        if (is_file($path) && !@unlink($path)) error_log('Roma document reference cleanup failed');
    }
    return ['ok'=>true, 'references'=>$result['references']];
}

function romaDocumentPolicyInput(array $input, array $settings): array
{
    $provider = $input['provider'] ?? null;
    $model = $input['model'] ?? null;
    $rules = $input['rules'] ?? [];
    $examples = $input['examples'] ?? [];
    requireThat(in_array($provider, ['openai', 'claude'], true)
        && is_string($model) && preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/D', $model)
        && is_array($rules) && !array_diff_key($rules, romaDocumentRules())
        && is_array($examples) && !array_diff_key($examples, romaDocumentRules()), 'invalid_input', 422);
    requireThat(!empty($settings['providers'][$provider]['api_key']), 'provider_not_configured', 422);
    foreach ([$rules,$examples] as $texts) {
        foreach ($texts as $text) {
            requireThat(is_string($text) && strlen($text) <= 2400 && preg_match('//u', $text), 'invalid_input', 422);
        }
    }
    return ['provider'=>$provider,'model'=>$model,
        'rules'=>array_filter(array_map('trim',$rules),fn($text)=>$text!==''),
        'examples'=>array_filter(array_map('trim',$examples),fn($text)=>$text!=='')];
}

function romaDocumentFields(string $slot):array
{
    return match($slot){
        'commercial_register'=>[
            'company'=>'Registered company name','registration'=>'Commercial registration number, exactly 10 digits',
            'issue_date'=>'Gregorian issue date, YYYY-MM-DD','expiry_date'=>'Gregorian expiration date, YYYY-MM-DD',
            'issue_region'=>'Place or region of issue',
        ],
        'vat_registration'=>['vat'=>'VAT registration number, exactly 15 digits'],
        'national_address'=>[
            'city'=>'City','street'=>'Street','address'=>'Full address as shown',
            'building_number'=>'Building number, 4 digits','postal_code'=>'Postal code, 5 digits',
        ],
        'owner_identity'=>['owner_name'=>'Full name on ID','owner_identity_number'=>'Identity number as shown'],
        'civil_register'=>['civil_number'=>'Civil registration number as shown'],
        default=>[],
    };
}

function romaSaveDocumentPolicy(array $input): array
{
    $actor = transaction(fn($db) => auth($db, ['admin']), false);
    $directory = dirname(__DIR__, 2) . '/.roma-integrations';
    $lock = fopen($directory . '/lock', 'c+');
    if (!$lock) throw new AppError('settings_unavailable', 503);
    try {
        requireThat(flock($lock, LOCK_EX), 'settings_unavailable', 503);
        $settings = romaIntegrationSettings();
        $policy = romaDocumentPolicyInput($input, $settings);
        $settings['workflow']['documents'] = $policy;
        $temporary = tempnam($directory, 'document-policy-');
        requireThat(is_string($temporary), 'settings_unavailable', 503);
        try {
            $json = json_encode($settings, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT);
            requireThat(chmod($temporary, 0600) && file_put_contents($temporary, $json) === strlen($json)
                && rename($temporary, $directory . '/settings.json'), 'settings_unavailable', 503);
        } finally {
            if (is_file($temporary)) unlink($temporary);
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    transaction(function (&$db) use ($actor, $policy) {
        audit($db, $actor['id'], 'document_policy_updated', ['provider' => $policy['provider'], 'model' => $policy['model']]);
    });
    return romaDocumentPolicyResponse($settings);
}
