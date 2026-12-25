import { WallClock } from "../../components/board";
import { MicIcon, MicOffIcon } from "../../components/icons";

/** The clock of the drill is the figure of the workspace; the microphone state is written beside it, in words. */
export function DrillClock({
  text,
  listening,
  supported,
}: {
  text: string;
  listening: boolean;
  supported: boolean;
}) {
  return (
    <div className="drill-clock">
      <WallClock text={text} />
      {supported && (
        <p className="drill-mic" data-listening={listening ? "" : undefined}>
          {listening ? <MicIcon className="size-5" /> : <MicOffIcon className="size-5" />}
          {listening ? "Ditado ligado" : "Ditado parado"}
        </p>
      )}
    </div>
  );
}
