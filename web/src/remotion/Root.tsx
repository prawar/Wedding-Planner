import { Composition, continueRender, delayRender } from "remotion";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "@fontsource/great-vibes/400.css";
import { sampleInvite } from "../invite/sample";
import { HaveliVideo, haveliDuration, type HaveliVideoProps } from "../invite/templates/haveli/video";
import { FPS, MangalamVideo, videoDuration, type MangalamVideoProps } from "../invite/templates/mangalam/video";

// Hold the first frame until every font the video uses has loaded.
const fontsReady = delayRender("Loading fonts");
Promise.all(
  ['600 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '400 40px "Tiro Devanagari Hindi"', '400 40px "Mukta"', '600 40px "Mukta"', '400 40px "Great Vibes"', '500 40px "Cormorant Garamond"'].map((f) =>
    document.fonts.load(f, "Aa आरव"),
  ),
).then(() => continueRender(fontsReady));

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="Haveli"
        component={HaveliVideo}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={haveliDuration(sampleInvite)}
        defaultProps={{ invite: sampleInvite, lang: "en" } satisfies HaveliVideoProps}
        calculateMetadata={({ props }) => ({ durationInFrames: haveliDuration(props.invite) })}
      />
    <Composition
      id="Mangalam"
      component={MangalamVideo}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={videoDuration(sampleInvite)}
      defaultProps={{ invite: sampleInvite, lang: "en" } satisfies MangalamVideoProps}
      calculateMetadata={({ props }) => ({ durationInFrames: videoDuration(props.invite) })}
    />
    </>
  );
}
