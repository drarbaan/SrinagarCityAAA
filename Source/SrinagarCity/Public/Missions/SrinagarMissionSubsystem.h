#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Core/SrinagarTypes.h"
#include "SrinagarMissionSubsystem.generated.h"

USTRUCT(BlueprintType)
struct SRINAGARCITY_API FSrinagarMissionRecord
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    FName MissionId = NAME_None;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    FText Title;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    EMissionCategory Category = EMissionCategory::EmergencyDispatch;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    TArray<FSrinagarMissionObjective> Objectives;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Mission")
    bool bIsCompleted = false;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnMissionUpdated, FName, MissionId);

UCLASS()
class SRINAGARCITY_API USrinagarMissionSubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Srinagar|Mission")
    bool StartMission(const FSrinagarMissionRecord& Mission);

    UFUNCTION(BlueprintCallable, Category = "Srinagar|Mission")
    bool CompleteObjective(FName ObjectiveId);

    UFUNCTION(BlueprintPure, Category = "Srinagar|Mission")
    bool HasActiveMission() const { return bHasActiveMission; }

    UFUNCTION(BlueprintPure, Category = "Srinagar|Mission")
    const FSrinagarMissionRecord& GetActiveMission() const { return ActiveMission; }

    UPROPERTY(BlueprintAssignable, Category = "Srinagar|Mission")
    FOnMissionUpdated OnMissionStarted;

    UPROPERTY(BlueprintAssignable, Category = "Srinagar|Mission")
    FOnMissionUpdated OnMissionCompleted;

private:
    UPROPERTY()
    FSrinagarMissionRecord ActiveMission;

    UPROPERTY()
    bool bHasActiveMission = false;
};
