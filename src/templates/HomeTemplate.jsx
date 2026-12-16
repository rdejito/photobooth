import Box from "@mui/material/Box";
import SiteNav from "../components/molecules/SiteNav.jsx";
import JoinRoomPanel from "../components/molecules/JoinRoomPanel.jsx";
import HomeHeroCopy from "../components/organisms/HomeHeroCopy.jsx";
import PhotoArtwork from "../components/organisms/PhotoArtwork.jsx";
import { photoArtworkStyles } from "../theme/styles/photoArtwork.js";
import {
  homeFooterAccentStyles,
  homeFooterStyles,
  homeHeroStyles,
  homeShellStyles,
} from "../theme/styles/homeTemplate.js";

/**
 * HomeTemplate — the complete layout of the landing screen: navigation, the
 * two-column hero (marketing copy + join card beside the photo collage) and
 * the footer. Composes molecules/organisms; the page simply forwards the join
 * form props through to JoinRoomPanel.
 *
 * @param {object} props
 * @param {string} props.roomInput - Current room-code field value.
 * @param {(value: string) => void} props.setRoomInput - Updates the field.
 * @param {string} props.joinStatus - Validation/error line, or "".
 * @param {(value: string) => void} props.setJoinStatus - Clears/updates status.
 * @param {() => void} props.createRoom - Creates a room from `roomInput`.
 * @param {(code: string) => void} props.joinRoom - Joins the typed room.
 */
export default function HomeTemplate(props) {
  return (
    <Box sx={homeShellStyles}>
      <SiteNav />

      <Box component="section" sx={homeHeroStyles}>
        <HomeHeroCopy />
        <Box sx={photoArtworkStyles.side}>
          <Box aria-hidden="true">
            <PhotoArtwork />
          </Box>
          <JoinRoomPanel {...props} />
        </Box>
      </Box>

      <Box component="footer" sx={homeFooterStyles}>
        <span>Photos are saved in this browser</span>
        <Box component="span" sx={homeFooterAccentStyles}>
          ·
        </Box>
        <span>© 2026 Little Moments. All rights reserved.</span>
      </Box>
    </Box>
  );
}