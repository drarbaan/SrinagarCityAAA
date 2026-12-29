#pragma once

#include "CoreMinimal.h"
#include "AIController.h"
#include "SrinagarPatrolAIController.generated.h"

class UBehaviorTree;

UCLASS()
class SRINAGARCITY_API ASrinagarPatrolAIController : public AAIController
{
    GENERATED_BODY()

public:
    static const FName KeyTargetActor;
    static const FName KeyPatrolLocation;

    ASrinagarPatrolAIController();

    UFUNCTION(BlueprintCallable, Category = "Srinagar|AI")
    void SetTargetActor(AActor* Target);

protected:
    virtual void OnPossess(APawn* InPawn) override;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Srinagar|AI")
    TObjectPtr<UBehaviorTree> BehaviorTreeAsset;
};
