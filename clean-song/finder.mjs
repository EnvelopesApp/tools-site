// "Find it again" in the background: a song and its words in, one list of places per word out.
import { again } from "./song-core.mjs";
onmessage = ({ data: { song, rate, words } }) => postMessage([...again(song, rate, words)]);
