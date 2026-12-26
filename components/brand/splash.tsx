import { LogoMark } from "./logo-mark";

// Runs before paint: the splash plays once per browser session.
const SESSION_GUARD = `try{if(sessionStorage.getItem("splash-seen"))document.documentElement.dataset.splash="off";else sessionStorage.setItem("splash-seen","1")}catch(e){}`;

/** Intro screen: the emblem fades in from the center, the name appears left to right, then the page is revealed. */
export function Splash() {
    return (
        <>
            <script dangerouslySetInnerHTML={{ __html: SESSION_GUARD }} />
            <div className="splash" aria-hidden="true">
                <LogoMark className="splash-emblem w-[min(72vw,320px)] text-foreground" />
                <span className="splash-name mt-10 text-xl font-light uppercase tracking-[0.55em] text-foreground sm:text-2xl">
                    Atelier
                </span>
            </div>
        </>
    );
}
