#pragma once

#include "CoreMinimal.h"
#include "SrinagarTypes.generated.h"

UENUM(BlueprintType)
enum class ESrinagarDistrict : uint8
{
    LalChowk         UMETA(DisplayName = "Lal Chowk & Residency Rd"),
    PoloView         UMETA(DisplayName = "Polo View & Zero Bridge"),
    DalLake          UMETA(DisplayName = "Dal Lake & Boulevard"),
    OldCity          UMETA(DisplayName = "Shehr-e-Khaas (Old City)"),
    Hazratbal        UMETA(DisplayName = "Hazratbal & Nishat"),
    Shankaracharya   UMETA(DisplayName = "Shankaracharya Hill"),
    Parimpora        UMETA(DisplayName = "Parimpora & Airport Corridor")
};

UENUM(BlueprintType)
enum class EKashmirSeason : uint8
{
    Sonth  UMETA(DisplayName = "Sonth (Spring)"),
    Retkol UMETA(DisplayName = "Retkol (Summer)"),
    Harud  UMETA(DisplayName = "Harud (Autumn / Chinar)"),
    Wandah UMETA(DisplayName = "Wandah (Winter / Chillai Kalan)")
};

UENUM(BlueprintType)
enum class EKashmirWeather : uint8
{
    ClearSky        UMETA(DisplayName = "Clear Mountain Sky"),
    ValleyMist      UMETA(DisplayName = "Dal Lake Morning Mist"),
    Overcast        UMETA(DisplayName = "Overcast"),
    MountainRain    UMETA(DisplayName = "Mountain Rain"),
    HeavySnow       UMETA(DisplayName = "Heavy Snowfall")
};

UENUM(BlueprintType)
enum class EMissionCategory : uint8
{
    EmergencyDispatch UMETA(DisplayName = "Emergency Dispatch"),
    LakeRescue        UMETA(DisplayName = "Dal Lake Rescue"),
    LogisticsConvoy   UMETA(DisplayName = "Logistics & Supply"),
    TacticalOps       UMETA(DisplayName = "Investigation & Tactical Ops")
};

USTRUCT(BlueprintType)
struct SRINAGARCITY_API FSrinagarGeoCoord
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|GIS")
    double Latitude = 34.0747444;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|GIS")
    double Longitude = 74.8204443;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|GIS")
    double AltitudeMeters = 1585.0;

    /** Converts WGS84 Lat/Lon to UE5 world centimeters anchored at Central Srinagar. */
    static FVector ToUnrealWorldCm(const FSrinagarGeoCoord& Coord)
    {
        constexpr double OriginLat = 34.0747444;
        constexpr double OriginLon = 74.8204443;
        constexpr double OriginAlt = 1585.0;
        constexpr double EarthRadiusMeters = 6378137.0;

        const double LatRad = FMath::DegreesToRadians(OriginLat);
        const double dLatRad = FMath::DegreesToRadians(Coord.Latitude - OriginLat);
        const double dLonRad = FMath::DegreesToRadians(Coord.Longitude - OriginLon);

        // UE5: +X East, +Y North (or +Y South depending on GIS convention; here +X=East, +Y=North, +Z=Up in cm)
        const double EastMeters = dLonRad * EarthRadiusMeters * FMath::Cos(LatRad);
        const double NorthMeters = dLatRad * EarthRadiusMeters;
        const double UpMeters = Coord.AltitudeMeters - OriginAlt;

        return FVector(EastMeters * 100.0, NorthMeters * 100.0, UpMeters * 100.0);
    }
};

USTRUCT(BlueprintType)
struct SRINAGARCITY_API FSrinagarClimateState
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Climate")
    EKashmirSeason Season = EKashmirSeason::Harud;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Climate")
    EKashmirWeather Weather = EKashmirWeather::ClearSky;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Climate", meta = (ClampMin = "0.0", ClampMax = "24.0"))
    float TimeOfDayHours = 7.5f;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Climate")
    float RoadWetness = 0.0f;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Climate")
    float SnowAccumulation = 0.0f;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Climate")
    float FogDensity = 0.02f;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Climate")
    float TireGripMultiplier = 1.0f;
};

USTRUCT(BlueprintType)
struct SRINAGARCITY_API FSrinagarMissionObjective
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    FName ObjectiveId = NAME_None;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    FText Description;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    ESrinagarDistrict District = ESrinagarDistrict::LalChowk;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Srinagar|Mission")
    FVector TargetWorldLocation = FVector::ZeroVector;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Srinagar|Mission")
    bool bCompleted = false;
};
