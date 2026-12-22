/**
 * Bolt case study clips (moved here from tools/clips, 2026-11-19). One composition per clip; each
 * clip's timings are the T table at the top of its file (Lavanya gives changes as numbers in chat).
 * `variant` switches the shape: wide 2:1 (desktop panels), tall 4:5 (features, and phone panels on
 * phones), square (decision 02 and the edge-case screens). `npm run render -- <study> <id> [shapes]` writes
 * MP4s and posters to ../public/work/<study>/; `npm run stills` the edge-case screens.
 */
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/600.css';
import '@fontsource/noto-sans/700.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import { Composition, Folder, Still as StillComp } from 'remotion';
import { VARIANTS, type Variant } from './phone/engine';
import { clipSchema, type ClipProps } from './phone/schema';
import { Fleet, fleetSchema } from './bolt/Fleet';
import { Menu } from './bolt/Menu';
import { Geofence } from './bolt/Geofence';
import { Devices } from './bolt/Devices';
import { Poi } from './bolt/Poi';
import { Subscriptions } from './bolt/Subscriptions';
import { Transporter, Li, Driver, Godown, DecTransporter, DecLi } from './fci/Phones';
import { Dsm, Solution } from './fci/Web';
import * as Emi from './emi/Clips';
import { peek, peekSchema, type PeekProps } from './emi/Peek';
import { GeofenceSlider, Still, Terrain, Vehicle, stillSchema } from './bolt/Decisions';

// size from the shape, length from `duration`
const fit = <P extends { variant: Variant; duration: number }>({ props }: { props: P }) => ({
  width: VARIANTS[props.variant].w,
  height: VARIANTS[props.variant].h,
  durationInFrames: Math.max(1, Math.round(props.duration * 30)),
});
const fitStill = <P extends { variant: Variant }>({ props }: { props: P }) => ({
  width: VARIANTS[props.variant].w,
  height: VARIANTS[props.variant].h,
});

// clip, component, length (s)
const EMI: [string, React.FC<ClipProps>, number][] = [
  ['solution', Emi.Solution, 14.6],
  ['onboarding', Emi.Onboarding, 21.4],
  ['home', Emi.CardHome, 8.9],
  ['bills', Emi.Bills, 15.4],
  ['emis', Emi.Emis, 7.9],
  ['stepper', Emi.Stepper, 8.2],
  ['calculator', Emi.Calculator, 9.6],
  ['on-its-way', Emi.OnItsWay, 7.7],
  ['activated', Emi.CardActivated, 8],
  ['foreclose', Emi.Foreclose, 11.8],
];
// contact sheets of any of them, for tools/peek-all.mjs
const Peek = peek({
  ...Object.fromEntries(EMI.map(([id, c]) => [`emi-${id}`, c])),
  ...Object.fromEntries(Emi.STILLS.map((screen) => [`emi-${screen}`, (p: ClipProps) => <Emi.EdgeStill {...p} screen={screen} />])),
});
const fitPeek = ({ props: { pages, scale, cols, height } }: { props: PeekProps }) => ({
  width: Math.round((cols * 880 * scale) / 2) * 2, height, durationInFrames: Math.max(1, pages.length),
});

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Folder name="Bolt">
      <Composition
        id="menu"
        component={Menu}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={393}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 13.6 }}
      />
      <Composition
        id="fleet"
        component={Fleet}
        schema={fleetSchema}
        calculateMetadata={fit}
        durationInFrames={510}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{
          variant: 'wide',
          background: '#faf7ff',
          duration: 8.63, // 1s shorter: the full sheet held 1s less (hers, 2026-11-21)
          carSpeed: 4,
          tapCar: 1.27,
          sheetInSeconds: 0.7,
          sheetUpStart: 3.17,
          sheetUpSeconds: 1.2,
          tapSheet: 6.53, // the full sheet held about 2.3s, was 3.3 (it read as stuck; hers, 2026-11-21)
          sheetOutSeconds: 1,
        }}
      />
      <Composition
        id="geofence"
        component={Geofence}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={234}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 14.33 }}
      />
      <Composition
        id="devices"
        component={Devices}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={195}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 14.25 }}
      />
      <Composition
        id="poi"
        component={Poi}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={195}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 13.88 }}
      />
      <Composition
        id="subscriptions"
        component={Subscriptions}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={183}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 14.43 }}
      />
      <Composition
        id="geofence-slider"
        component={GeofenceSlider}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={180}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'square', background: '#faf7ff', duration: 6 }}
      />
      <Composition
        id="terrain"
        component={Terrain}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={135}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'square', background: '#faf7ff', duration: 9 }}
      />
      <Composition
        id="vehicle"
        component={Vehicle}
        schema={clipSchema}
        calculateMetadata={fit}
        durationInFrames={144}
        fps={30}
        width={1600}
        height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 9.63 }}
      />
      <StillComp
        id="low-balance"
        component={Still}
        schema={stillSchema}
        calculateMetadata={fitStill}
        width={900}
        height={1860}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 1, src: 'bolt/subs/low-balance.png' }}
      />
      <StillComp
        id="grace-period"
        component={Still}
        schema={stillSchema}
        calculateMetadata={fitStill}
        width={900}
        height={1860}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 1, src: 'bolt/subs/grace-period.png' }}
      />
    </Folder>
    {/* FCI (2026-11-23): frames from her Prototypes page; times in each clip's T table */}
    <Folder name="FCI">
      <Composition id="dsm" component={Dsm} schema={clipSchema} calculateMetadata={fit} durationInFrames={459} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'wide', background: '#faf7ff', duration: 15.3 }} />
      <Composition id="solution" component={Solution} schema={clipSchema} calculateMetadata={fit} durationInFrames={321} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'wide', background: '#faf7ff', duration: 18.5 }} />
      <Composition id="transporter" component={Transporter} schema={clipSchema} calculateMetadata={fit} durationInFrames={408} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 18.4 }} />
      <Composition id="li" component={Li} schema={clipSchema} calculateMetadata={fit} durationInFrames={486} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 16.2 }} />
      <Composition id="driver" component={Driver} schema={clipSchema} calculateMetadata={fit} durationInFrames={288} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 8.3 }} />
      <Composition id="godown" component={Godown} schema={clipSchema} calculateMetadata={fit} durationInFrames={402} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 16.7 }} />
      <Composition id="dec-transporter" component={DecTransporter} schema={clipSchema} calculateMetadata={fit} durationInFrames={237} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 7.9 }} />
      <Composition id="dec-li" component={DecLi} schema={clipSchema} calculateMetadata={fit} durationInFrames={198} fps={30} width={1600} height={800}
        defaultProps={{ variant: 'tall', background: '#faf7ff', duration: 6.6 }} />
    </Folder>
    {/* EMI Card (2026-12-22): frames from the copies in her EMI file; ids carry emi- as names must be unique */}
    <Folder name="EMI">
      {EMI.map(([id, component, duration]) => (
        <Composition key={id} id={`emi-${id}`} component={component} schema={clipSchema} calculateMetadata={fit} durationInFrames={300} fps={30} width={880} height={1320}
          defaultProps={{ variant: 'tall' as Variant, background: '#faf7ff', duration }} />
      ))}
      <Composition id="emi-peek" component={Peek} schema={peekSchema} calculateMetadata={fitPeek} durationInFrames={1} fps={30} width={880} height={1320}
        defaultProps={{ pages: [[['emi-bills', 9, 'tall']]] as PeekProps['pages'], scale: 1, cols: 1, height: 1320 }} />
      {Emi.STILLS.map((screen) => (
        <StillComp key={screen} id={`emi-${screen}`} component={Emi.EdgeStill} calculateMetadata={fitStill} width={880} height={1320}
          defaultProps={{ variant: 'tall' as Variant, background: '#faf7ff', duration: 1, screen }} />
      ))}
    </Folder>
    </>
  );
};
