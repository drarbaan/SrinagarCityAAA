#include "AI/SrinagarPatrolAIController.h"
#include "BehaviorTree/BehaviorTree.h"
#include "BehaviorTree/BlackboardComponent.h"
#include "SrinagarCity.h"

const FName ASrinagarPatrolAIController::KeyTargetActor(TEXT("TargetActor"));
const FName ASrinagarPatrolAIController::KeyPatrolLocation(TEXT("PatrolLocation"));

ASrinagarPatrolAIController::ASrinagarPatrolAIController()
{
    PrimaryActorTick.bCanEverTick = false;
}

void ASrinagarPatrolAIController::OnPossess(APawn* InPawn)
{
    Super::OnPossess(InPawn);

    if (BehaviorTreeAsset)
    {
        RunBehaviorTree(BehaviorTreeAsset);
        UE_LOG(LogSrinagarCity, Verbose, TEXT("AIController %s running BT %s"),
            *GetName(), *BehaviorTreeAsset->GetName());
    }
}

void ASrinagarPatrolAIController::SetTargetActor(AActor* Target)
{
    if (UBlackboardComponent* BB = GetBlackboardComponent())
    {
        if (Target)
        {
            BB->SetValueAsObject(KeyTargetActor, Target);
        }
        else
        {
            BB->ClearValue(KeyTargetActor);
        }
    }
}
