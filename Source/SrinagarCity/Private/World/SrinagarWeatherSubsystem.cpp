#include "World/SrinagarWeatherSubsystem.h"
#include "SrinagarCity.h"

FSrinagarClimateState USrinagarWeatherSubsystem::ComputeClimateForPreset(
    EKashmirSeason Season,
    EKashmirWeather Weather,
    float TimeOfDayHours)
{
    FSrinagarClimateState State;
    State.Season = Season;
    State.Weather = Weather;
    State.TimeOfDayHours = FMath::Fmod(TimeOfDayHours + 24.0f, 24.0f);

    switch (Weather)
    {
    case EKashmirWeather::ClearSky:
        State.RoadWetness = 0.0f;
        State.SnowAccumulation = (Season == EKashmirSeason::Wandah) ? 0.35f : 0.0f;
        State.FogDensity = 0.015f;
        State.TireGripMultiplier = (Season == EKashmirSeason::Wandah) ? 0.85f : 1.0f;
        break;

    case EKashmirWeather::ValleyMist:
        State.RoadWetness = 0.2f;
        State.SnowAccumulation = (Season == EKashmirSeason::Wandah) ? 0.4f : 0.0f;
        State.FogDensity = 0.14f;
        State.TireGripMultiplier = 0.92f;
        break;

    case EKashmirWeather::Overcast:
        State.RoadWetness = 0.1f;
        State.SnowAccumulation = (Season == EKashmirSeason::Wandah) ? 0.45f : 0.0f;
        State.FogDensity = 0.04f;
        State.TireGripMultiplier = 0.95f;
        break;

    case EKashmirWeather::MountainRain:
        State.RoadWetness = 0.9f;
        State.SnowAccumulation = 0.0f;
        State.FogDensity = 0.08f;
        State.TireGripMultiplier = 0.72f;
        break;

    case EKashmirWeather::HeavySnow:
        State.RoadWetness = 0.25f;
        State.SnowAccumulation = (Season == EKashmirSeason::Wandah) ? 0.95f : 0.55f;
        State.FogDensity = 0.16f;
        State.TireGripMultiplier = 0.52f;
        break;
    }

    return State;
}

void USrinagarWeatherSubsystem::ApplyClimatePreset(
    EKashmirSeason Season,
    EKashmirWeather Weather,
    float TimeOfDayHours)
{
    CurrentState = ComputeClimateForPreset(Season, Weather, TimeOfDayHours);
    OnClimateChanged.Broadcast(CurrentState);

    UE_LOG(LogSrinagarCity, Log,
        TEXT("Climate updated -> Season=%d Weather=%d Time=%.2fh Snow=%.2f Wet=%.2f Grip=%.2f"),
        static_cast<int32>(CurrentState.Season),
        static_cast<int32>(CurrentState.Weather),
        CurrentState.TimeOfDayHours,
        CurrentState.SnowAccumulation,
        CurrentState.RoadWetness,
        CurrentState.TireGripMultiplier);
}

void USrinagarWeatherSubsystem::AdvanceTimeOfDay(float DeltaHours)
{
    CurrentState.TimeOfDayHours = FMath::Fmod(CurrentState.TimeOfDayHours + DeltaHours + 24.0f, 24.0f);
    OnClimateChanged.Broadcast(CurrentState);
}

float USrinagarWeatherSubsystem::GetSolarElevationDegrees() const
{
    // Peak solar elevation around 12:30 local time; adjusted slightly by Kashmir season.
    float PeakElevation = 56.0f;
    switch (CurrentState.Season)
    {
    case EKashmirSeason::Retkol: PeakElevation = 79.0f; break;
    case EKashmirSeason::Sonth:  PeakElevation = 60.0f; break;
    case EKashmirSeason::Harud:  PeakElevation = 52.0f; break;
    case EKashmirSeason::Wandah: PeakElevation = 33.0f; break;
    }

    const float NormalizedDay = FMath::Cos(((CurrentState.TimeOfDayHours - 12.5f) / 12.0f) * PI);
    return NormalizedDay * PeakElevation;
}
