export interface CharterRoomProps {
  initialChoices?: Record<string, string>
  reducedMotion?: boolean
  onComplete?: (choices: Record<string, string>, skyScore: number) => void
  onReplay?: () => void
  onClose: () => void
}

export declare function CharterRoom(props: CharterRoomProps): JSX.Element
