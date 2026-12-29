#include "Missions/SrinagarMissionSubsystem.h"
#include "SrinagarCity.h"

bool USrinagarMissionSubsystem::StartMission(const FSrinagarMissionRecord& Mission)
{
    if (Mission.MissionId.IsNone() || Mission.Objectives.IsEmpty())
    {
        UE_LOG(LogSrinagarCity, Warning, TEXT("Cannot start mission with empty ID or zero objectives."));
        return false;
    }

    ActiveMission = Mission;
    ActiveMission.bIsCompleted = false;
    for (FSrinagarMissionObjective& Obj : ActiveMission.Objectives)
    {
        Obj.bCompleted = false;
    }

    bHasActiveMission = true;
    OnMissionStarted.Broadcast(ActiveMission.MissionId);
    UE_LOG(LogSrinagarCity, Log, TEXT("Started mission: %s"), *ActiveMission.MissionId.ToString());
    return true;
}

bool USrinagarMissionSubsystem::CompleteObjective(FName ObjectiveId)
{
    if (!bHasActiveMission || ObjectiveId.IsNone())
    {
        return false;
    }

    bool bFound = false;
    bool bAllDone = true;

    for (FSrinagarMissionObjective& Obj : ActiveMission.Objectives)
    {
        if (Obj.ObjectiveId == ObjectiveId)
        {
            Obj.bCompleted = true;
            bFound = true;
        }
        if (!Obj.bCompleted)
        {
            bAllDone = false;
        }
    }

    if (bFound && bAllDone)
    {
        ActiveMission.bIsCompleted = true;
        bHasActiveMission = false;
        OnMissionCompleted.Broadcast(ActiveMission.MissionId);
        UE_LOG(LogSrinagarCity, Log, TEXT("Completed mission: %s"), *ActiveMission.MissionId.ToString());
    }

    return bFound;
}
