import type { Song } from "@/audio/chipSong";
import { giant } from "@/audio/songs/giant";
import { capsulas, escape } from "@/audio/songs/ship";

/**
 * Lo que suena. Por ahora son tres temas prestados de Iluminary, los que Hector ya había elegido: la canción de los que
 * duermen en las cápsulas, la del escape y la del guardián. Cuando estén los propios, se cambian acá o en FILES (music.ts).
 */
export type SongId = "calm" | "fight" | "boss";
export const SONGS: Record<SongId, Song> = { calm: capsulas, fight: escape, boss: giant };
