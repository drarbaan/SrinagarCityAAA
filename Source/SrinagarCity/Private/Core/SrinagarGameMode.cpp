#include "Core/SrinagarGameMode.h"
#include "Player/SrinagarCharacter.h"
#include "World/SrinagarWeatherSubsystem.h"
#include "SrinagarCity.h"

ASrinagarGameMode::ASrinagarGameMode()
{
    PrimaryActorTick.bCanEverTick = false;
    DefaultPawnClass = ASrinagarCharacter::StaticClass();
}

void ASrinagarGameMode::BeginPlay()
{
    Super::BeginPlay();

    if (UWorld* World = GetWorld())
    {
        if (USrinagarWeatherSubsystem* WeatherSubsystem = World->GetSubsystem<USrinagarWeatherSubsystem>())
        {
            WeatherSubsystem->ApplyClimatePreset(InitialSeason, InitialWeather, InitialTimeOfDayHours);
        }
    }

    UE_LOG(LogSrinagarCity, Log, TEXT("SrinagarGameMode initialized."));
}
