import HomeTemplate from "../templates/HomeTemplate.jsx";

/**
 * HomePage — the landing screen (join / create room).
 *
 * Page is a thin shell over HomeTemplate; it exists as the Atomic-Design page
 * layer so routing/entry points name a "page" while the layout details live in
 * the template and the join card stays a reusable molecule.
 *
 * @param {object} props
 * @param {string} props.roomInput - Current room-code field value.
 * @param {(value: string) => void} props.setRoomInput - Updates the field.
 * @param {string} props.joinStatus - Validation/error line, or "".
 * @param {(value: string) => void} props.setJoinStatus - Clears/updates status.
 * @param {() => void} props.createRoom - Creates a room from `roomInput`.
 * @param {(code: string) => void} props.joinRoom - Joins the typed room.
 */
export default function HomePage(props) {
  return <HomeTemplate {...props} />;
}