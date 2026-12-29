#include "Misc/AutomationTest.h"
#include "Core/SrinagarTypes.h"
#include "World/SrinagarWeatherSubsystem.h"

#if WITH_DEV_AUTOMATION_TESTS

IMPLEMENT_SIMPLE_AUTOMATION_TEST(
    FSrinagarGeoProjectionTest,
    "SrinagarCity.GIS.OriginAndDalLakeProjection",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::ProductFilter)

bool FSrinagarGeoProjectionTest::RunTest(const FString& Parameters)
{
    const FSrinagarGeoCoord Origin{ 34.0747444, 74.8204443, 1585.0 };
    const FVector OriginCm = FSrinagarGeoCoord::ToUnrealWorldCm(Origin);
    TestTrue(TEXT("Origin maps near zero"), OriginCm.IsNearlyZero(1.0f));

    const FSrinagarGeoCoord DalLake{ 34.1137233, 74.8700063, 1583.0 };
    const FVector DalCm = FSrinagarGeoCoord::ToUnrealWorldCm(DalLake);
    TestTrue(TEXT("Dal Lake is north (+Y) and east (+X) of Central Srinagar"), DalCm.X > 400000.0 && DalCm.Y > 400000.0);
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(
    FSrinagarWinterClimateTest,
    "SrinagarCity.Climate.WandahHeavySnow",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::ProductFilter)

bool FSrinagarWinterClimateTest::RunTest(const FString& Parameters)
{
    const FSrinagarClimateState State = USrinagarWeatherSubsystem::ComputeClimateForPreset(
        EKashmirSeason::Wandah,
        EKashmirWeather::HeavySnow,
        9.0f);

    TestTrue(TEXT("Wandah HeavySnow accumulates high snow"), State.SnowAccumulation > 0.9f);
    TestTrue(TEXT("HeavySnow reduces vehicle tire grip"), State.TireGripMultiplier < 0.6f);
    return true;
}

#endif
