import Box from "@mui/material/Box";
import { photoArtworkStyles } from "../../theme/styles/photoArtwork.js";

/**
 * InstantPhoto — one tilted instant photo with its captioned decorative
 * artwork.
 *
 * @param {object} props
 * @param {number} props.top - Absolute top offset, in design units.
 * @param {number} props.left - Absolute left offset, in design units.
 * @param {number} props.rotate - Tilt, in degrees.
 * @param {string} props.background - CSS background for the photo area.
 * @param {string} props.caption - Caption text under the photo.
 * @param {React.ReactNode} props.children - Artwork inside the photo.
 */
function InstantPhoto({ top, left, rotate, background, caption, children }) {
  return (
    <Box sx={{ ...photoArtworkStyles.instantPhoto, top, left, transform: `rotate(${rotate}deg)` }}>
      <Box sx={{ ...photoArtworkStyles.photoImage, background }}>{children}</Box>
      <Box sx={photoArtworkStyles.photoCaption}>{caption}</Box>
    </Box>
  );
}

/**
 * PhotoArtwork — the decorative polaroid collage on the home hero: two tilted
 * instant photos (a flower and a three-person crew), orbit rings, sparkles and
 * the "UP TO 4 IN ONE FRAME" badge. Purely decorative.
 */
export default function PhotoArtwork() {
  return (
    <Box className="photo-art" sx={photoArtworkStyles.photoArt}>
      <Box sx={photoArtworkStyles.sparkleGold}>✦</Box>
      <Box sx={photoArtworkStyles.sparklePeach}>✧</Box>
      <Box sx={photoArtworkStyles.orbitWide} />
      <Box sx={photoArtworkStyles.orbitNarrow} />
      <InstantPhoto
        top={32}
        left={78}
        rotate={-12}
        background="radial-gradient(circle at 70% 31%, rgba(255,222,158,0.9) 0 8%, transparent 9%), linear-gradient(146deg, #e5a985, #b56770 53%, #553c59)"
        caption="a day worth keeping"
      >
        <Box component="span" sx={photoArtworkStyles.flowerGlyph}>
          ✿
        </Box>
      </InstantPhoto>
      <InstantPhoto
        top={18}
        left={151}
        rotate={9}
        background="radial-gradient(ellipse at 50% 115%, #867384 0 36%, transparent 37%), linear-gradient(145deg, #f0c4a6, #d88a8f 56%, #756078)"
        caption="the photobooth crew"
      >
        <Box component="span" sx={photoArtworkStyles.crewRow}>
          {[0, 1, 2].map((person) => (
            <Box
              component="span"
              key={person}
              sx={{
                ...photoArtworkStyles.crewPerson,
                backgroundColor: ["rgba(255,237,216,0.85)", "rgba(247,218,190,0.9)", "rgba(255,237,216,0.85)"][person],
              }}
            >
              ☺
            </Box>
          ))}
        </Box>
        <Box sx={photoArtworkStyles.crewSparkle}>✦</Box>
      </InstantPhoto>
      <Box sx={photoArtworkStyles.badge}>
        UP TO
        <br />
        4 IN ONE
        <br />
        FRAME
      </Box>
    </Box>
  );
}