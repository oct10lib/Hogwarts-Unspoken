import { useEffect } from "react";
import { CurtainPage } from "./CurtainPage";
import { useGameMusic } from "./GameMusic";
import { startCurtainMusic } from "./gameMusic";
/** Standalone author preview: never touches identity or normal story/curtain saves. */
export function CurtainPreview({ thanks = false }: { thanks?: boolean }) {
  const control = useGameMusic({ day: 0, runKey: "curtain-direct-preview", preview: true });
  useEffect(() => { startCurtainMusic(); }, []);
  const leave = () => location.assign("./");
  return <>{control}<CurtainPage saveKey="curtain-direct-preview" preview initialScreen={thanks ? "thanks" : "credits"} onBack={leave} onRestart={leave} /></>;
}
