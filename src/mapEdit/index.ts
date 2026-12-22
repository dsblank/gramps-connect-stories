// @gramps-connect/story/map-edit: the map editor's model, map files and
// geometry -- plain functions, no React or map library, shared by the
// Story Editor and Gramps Connect's own map editor.
export {
  addToSession, assembleForSaving, lockPart, prepareForEditing,
  type EditableGeometry, type EditablePart, type EditMode, type EditSession, type SavedPart,
} from "./model.js";
export {
  IMAGE_OVERLAY_PROPERTY, isKmlLine, isKmlRegion, lineCoordsOf, mapFileText, mapItemToGeoJson, MAX_UNZIPPED_KML_BYTES, MEDIA_HANDLE_PREFIX,
  overlaySourceOfText, parseMapFile, polygonRingsOf, SOURCE_PROPERTY, type ImageOverlay,
} from "./mapFile.js";
export { edtfToTimespan, shapesInYear, shapeTimespan, timespanToEdtf, type Timespan } from "../shapeDates.js";
export { timespanToDate } from "./timespanDate.js";
export {
  cornersFromBox, kmlBounds, kmlCenter, kmlOverlayBounds, kmlOverlayCenter, mercatorBearing, mercatorDistance, rotatePoint,
  scalePoint, unionBounds, type OverlayCorners,
} from "./geometry.js";
