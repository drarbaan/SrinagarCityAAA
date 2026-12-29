using UnrealBuildTool;
using System.Collections.Generic;

public class SrinagarCityEditorTarget : TargetRules
{
    public SrinagarCityEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("SrinagarCity");
    }
}
