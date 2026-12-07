/*
 * Site content lives in content.json. Edit it from the admin panel at /admin
 * (or by hand). Text in [BRACKETS] is a placeholder waiting for real content.
 *
 * site   – name, kicker and tagline on the opening screen.
 * tracks – the four timeline tracks and their clips (start / len in seconds,
 *          the timeline is 300 s long). Optional per clip: video, image (URLs).
 * tower  – control tower texts in English (en) and Hebrew (he).
 */
import data from './content.json';

export const { site, tracks, tower } = data;
export default data;
