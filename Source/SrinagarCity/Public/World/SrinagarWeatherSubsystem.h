#pragma once

#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "Core/SrinagarTypes.h"
#include "SrinagarWeatherSubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnSrinagarClimateChanged, const FSrinagarClimateState&, NewState);

UCLASS()
class SRINAGARCITY_API USrinagarWeatherSubsystem : public UWorldSubsystem
{
    GENERATED_BODY()

public:
    /** Pure helper so climate calculation can be unit-tested headless without a UWorld. */
    static FSrinagarClimateState ComputeClimateForPreset(
        EKashmirSeason Season,
        EKashmirWeather Weather,
        float TimeOfDayHours);

    UFUNCTION(BlueprintCallable, Category = "Srinagar|Climate")
    void ApplyClimatePreset(EKashmirSeason Season, EKashmirWeather Weather, float TimeOfDayHours);

    UFUNCTION(BlueprintCallable, Category = "Srinagar|Climate")
    void AdvanceTimeOfDay(float DeltaHours);

    UFUNCTION(BlueprintPure, Category = "Srinagar|Climate")
    const FSrinagarClimateState& GetClimateState() const { return CurrentState; }

    /** Solar elevation in degrees approximated for Srinagar (~34.07 N). */
    UFUNCTION(BlueprintPure, Category = "Srinagar|Climate")
    float GetSolarElevationDegrees() const;

    UPROPERTY(BlueprintAssignable, Category = "Srinagar|Climate")
    FOnSrinagarClimateChanged OnClimateChanged;

private:
    UPROPERTY()
    FSrinagarClimateState CurrentState;
};
