#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Core/SrinagarTypes.h"
#include "SrinagarGameMode.generated.h"

UCLASS()
class SRINAGARCITY_API ASrinagarGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    ASrinagarGameMode();

    virtual void BeginPlay() override;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Srinagar|Defaults")
    EKashmirSeason InitialSeason = EKashmirSeason::Harud;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Srinagar|Defaults")
    EKashmirWeather InitialWeather = EKashmirWeather::ClearSky;

    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Srinagar|Defaults")
    float InitialTimeOfDayHours = 7.5f;
};
