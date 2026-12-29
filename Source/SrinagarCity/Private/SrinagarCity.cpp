#include "SrinagarCity.h"

DEFINE_LOG_CATEGORY(LogSrinagarCity);

void FSrinagarCityModule::StartupModule()
{
    UE_LOG(LogSrinagarCity, Log, TEXT("SrinagarCity module started (Origin: 34.074744 N, 74.820444 E)."));
}

void FSrinagarCityModule::ShutdownModule()
{
    UE_LOG(LogSrinagarCity, Log, TEXT("SrinagarCity module shut down."));
}

IMPLEMENT_PRIMARY_GAME_MODULE(FSrinagarCityModule, SrinagarCity, "SrinagarCity");
