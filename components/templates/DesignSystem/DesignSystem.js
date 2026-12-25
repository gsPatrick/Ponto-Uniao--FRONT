"use client";
import BrandStage from "@/components/organisms/BrandStage/BrandStage";
import ColorSection from "@/components/organisms/ColorSection/ColorSection";
import ComponentsSection from "@/components/organisms/ComponentsSection/ComponentsSection";
import Directions from "@/components/organisms/Directions/Directions";
import DsHeader from "@/components/organisms/DsHeader/DsHeader";
import MotionSection from "@/components/organisms/MotionSection/MotionSection";
import TypeSection from "@/components/organisms/TypeSection/TypeSection";
import useTheme from "@/hooks/useTheme";

export default function DesignSystem() {
  const [theme, setTheme] = useTheme();
  return (
    <>
      <DsHeader theme={theme} onTheme={setTheme} />
      <main>
        <BrandStage />
        <Directions theme={theme} onTheme={setTheme} />
        <ColorSection theme={theme} />
        <TypeSection theme={theme} />
        <MotionSection />
        <ComponentsSection />
      </main>
    </>
  );
}
