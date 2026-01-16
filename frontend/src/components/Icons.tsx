/**
 * SVG иконки для инструментов планировщика
 */
import { FaHammer, FaCouch, FaTree } from 'react-icons/fa'

export const SelectIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="m22,17.928v5.572c0,.276-.224.5-.5.5s-.5-.224-.5-.5v-5.572c0-1.654-1.128-3.059-2.742-3.417l-6.866-1.523c-.229-.051-.392-.254-.392-.488v-6.893c0-.789-.535-1.471-1.244-1.586-.447-.071-.886.046-1.227.336-.336.286-.529.703-.529,1.143v13.638c0,.192-.11.367-.283.45-.173.085-.378.061-.529-.059l-2.637-2.1c-.632-.589-1.583-.557-2.146.045-.564.604-.533,1.557.07,2.123l3.719,3.54c.2.19.208.507.018.707-.099.103-.23.155-.362.155-.124,0-.248-.046-.345-.138l-3.716-3.538c-1.002-.94-1.055-2.526-.114-3.533.94-1.005,2.523-1.06,3.53-.119l1.796,1.428V5.5c0-.734.321-1.429.881-1.905.561-.476,1.304-.679,2.035-.562,1.188.193,2.084,1.299,2.084,2.573v6.492l6.475,1.436c2.075.46,3.525,2.267,3.525,4.393ZM4.777,10.23c.23-.153.292-.463.14-.693-.6-.902-.917-1.953-.917-3.037,0-3.033,2.467-5.5,5.5-5.5s5.5,2.467,5.5,5.5c0,1.084-.317,2.135-.916,3.037-.153.23-.091.541.14.693.085.057.181.083.276.083.161,0,.32-.079.416-.223.709-1.067,1.084-2.309,1.084-3.591,0-3.584-2.916-6.5-6.5-6.5S3,2.916,3,6.5c0,1.282.375,2.523,1.083,3.591.152.229.462.292.693.14Z"/>
  </svg>
)

export const MoveIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 9L2 12L5 15M9 5L12 2L15 5M15 19L12 22L9 19M19 9L22 12L19 15M12 2V22M2 12H22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export const EditIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M18.5 2.5C18.8978 2.10217 19.4374 1.87868 20 1.87868C20.5626 1.87868 21.1022 2.10217 21.5 2.5C21.8978 2.89782 22.1213 3.43739 22.1213 4C22.1213 4.56261 21.8978 5.10217 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export const CreateIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="m12,0C5.383,0,0,5.383,0,12s5.383,12,12,12h12v-12C24,5.383,18.617,0,12,0Zm11,23h-11c-6.065,0-11-4.935-11-11S5.935,1,12,1s11,4.935,11,11v11Zm-10.5-11.5h4.5v1h-4.5v4.5h-1v-4.5h-4.5v-1h4.5v-4.5h1v4.5Z"/>
  </svg>
)

export const SnapOnIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M19,8.424V7A7,7,0,0,0,5,7V8.424A5,5,0,0,0,2,13v6a5.006,5.006,0,0,0,5,5H17a5.006,5.006,0,0,0,5-5V13A5,5,0,0,0,19,8.424ZM7,7A5,5,0,0,1,17,7V8H7ZM20,19a3,3,0,0,1-3,3H7a3,3,0,0,1-3-3V13a3,3,0,0,1,3-3H17a3,3,0,0,1,3,3Z"/>
    <path d="M12,14a1,1,0,0,0-1,1v2a1,1,0,0,0,2,0V15A1,1,0,0,0,12,14Z"/>
  </svg>
)

export const SnapOffIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" opacity="0.5">
    <path d="M19,8.424V7A7,7,0,0,0,5,7V8.424A5,5,0,0,0,2,13v6a5.006,5.006,0,0,0,5,5H17a5.006,5.006,0,0,0,5-5V13A5,5,0,0,0,19,8.424ZM7,7A5,5,0,0,1,17,7V8H7ZM20,19a3,3,0,0,1-3,3H7a3,3,0,0,1-3-3V13a3,3,0,0,1,3-3H17a3,3,0,0,1,3,3Z"/>
    <path d="M12,14a1,1,0,0,0-1,1v2a1,1,0,0,0,2,0V15A1,1,0,0,0,12,14Z"/>
    <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

// Иконки для инструментов создания
export const WallIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="10" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="2" fill="currentColor" opacity="0.3"/>
    <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <line x1="3" y1="14" x2="21" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

export const RoomIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M4 8H20M8 4V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
  </svg>
)

export const DoorIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="4" width="8" height="16" rx="1" stroke="currentColor" strokeWidth="2" fill="none"/>
    <path d="M6 4C6 4 6 8 6 12C6 16 6 20 6 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"/>
    <circle cx="11" cy="12" r="1.5" fill="currentColor"/>
  </svg>
)

export const WindowIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="6" width="14" height="12" rx="1" stroke="currentColor" strokeWidth="2" fill="none"/>
    <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <line x1="12" y1="6" x2="12" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

export const FurnitureIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="8" width="16" height="4" rx="1" stroke="currentColor" strokeWidth="2" fill="currentColor" opacity="0.3"/>
    <rect x="4" y="14" width="16" height="4" rx="1" stroke="currentColor" strokeWidth="2" fill="currentColor" opacity="0.3"/>
    <line x1="4" y1="12" x2="4" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <line x1="20" y1="12" x2="20" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

// Иконки для нового меню в стиле Planner5D (единый стиль - react-icons)
export const BuildIcon = () => <FaHammer size={24} />

export const InteriorIcon = () => <FaCouch size={24} />

export const ExteriorIcon = () => <FaTree size={24} />

export const MyItemsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
    <path d="M9 3V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M3 9H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M3 15H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

export const NewItemsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
    <path d="M12 8V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M8 12H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

export const SearchFurnitureIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
    <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)
