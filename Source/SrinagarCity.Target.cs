using UnrealBuildTool;
using System.Collections.Generic;

public class SrinagarCityTarget : TargetRules
{
    public SrinagarCityTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("SrinagarCity");
    }
}
