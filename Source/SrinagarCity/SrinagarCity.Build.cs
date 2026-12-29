using UnrealBuildTool;

public class SrinagarCity : ModuleRules
{
    public SrinagarCity(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

        PublicDependencyModuleNames.AddRange(new string[]
        {
            "Core",
            "CoreUObject",
            "Engine",
            "InputCore",
            "EnhancedInput",
            "AIModule",
            "Niagara"
        });

        PrivateDependencyModuleNames.AddRange(new string[]
        {
            "GameplayTasks",
            "PhysicsCore"
        });
    }
}
