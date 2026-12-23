import { AnchoredPop } from "./AnchoredPop";
import { AppScreen } from "./AppScreen";
import type { Phone } from "./types";
import { vars } from "./vars";

/** An iPhone showing one of the app's screens, with the card its store frame lifts out of it. */
export function Device({ phone, className }: { phone: Phone; className?: string }) {
  const { pop } = phone;
  const popStyle = pop
    ? vars({ left: pop.left, top: pop.top, width: pop.width, "--rot": pop.rot })
    : undefined;
  return (
    <div
      className={`device${phone.cropped ? " is-cropped" : ""}${className ? " " + className : ""}`}
      style={vars({ "--tilt": phone.tilt })}
    >
      <div className="phone">
        <AppScreen node={phone.screen} />
      </div>
      {pop && popStyle &&
        (pop.anchor ? (
          <AnchoredPop anchor={pop.anchor} nudge={pop.nudge} style={popStyle}>
            <AppScreen node={pop.screen} />
          </AnchoredPop>
        ) : (
          <div className="pop" style={popStyle}>
            <AppScreen node={pop.screen} />
          </div>
        ))}
    </div>
  );
}
