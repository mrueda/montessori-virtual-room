import { StudioDialog } from "../studio/Studio";
import { activity } from "./activity";

export function DataPlots({ close }: { close: () => void }) {
  return <StudioDialog activity={activity} close={close} />;
}
