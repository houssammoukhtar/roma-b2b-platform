<?php
declare(strict_types=1);

function b2bStaffAccess(array $db,array $actor):array {
    $rights=['queue','review','assigned','assign','accounting','messages','notes'];
    $groups=['review','follow_up','accounting'];
    if($actor['role']==='admin')return ['rights'=>$rights,'groups'=>$groups];
    $role=$db['b2b_staff_roles'][$actor['id']]??'';
    $profile=$db['b2b_staff_access'][$actor['id']]??null;
    if(is_array($profile)){
       return [
          'rights'=>array_values(array_intersect($rights,$profile['rights']??[])),
          'groups'=>array_values(array_intersect($groups,$profile['groups']??[]))
       ];
    }
    return match($role){
       'reviewer'=>['rights'=>['assigned','accounting','messages','notes'],'groups'=>['review','follow_up','accounting']],
       'accountant'=>['rights'=>['assigned','accounting','messages','notes'],'groups'=>['review','follow_up','accounting']],
       default=>['rights'=>[],'groups'=>[]],
    };
}
function b2bHasStaffRight(array $db,array $actor,string $right):bool {
    return in_array($right,b2bStaffAccess($db,$actor)['rights'],true);
}

function b2bCanFollowUp(array $db,array $app,array $actor):bool {
    return $actor['role']==='admin'
      || (b2bHasStaffRight($db,$actor,'assigned')&&($app['assignment']['user_id']??null)===$actor['id']);
}
function b2bCanViewApplication(array $db,array $app,array $actor):bool {
    if(($app['qa_tag']??null)==='approval_flow_qa')return $actor['role']==='admin'&&($app['qa_reviewer']??null)===$actor['id'];
    if(($app['qa_tag']??null)==='launch_rehearsal')return $actor['role']==='admin'||b2bCanFollowUp($db,$app,$actor);
    if(($app['qa_tag']??null)==='customer_dashboard_preview')return $actor['role']==='admin';
    if(!empty($app['approval_link_test']))return $actor['role']==='admin';
    return (empty($app['section_review'])&&!isset($db['b2b_staff_access'][$actor['id']]))
       ||b2bHasStaffRight($db,$actor,'queue')||b2bCanFollowUp($db,$app,$actor);
}
