export interface CameraRig {
  yaw: number
  pitch: number
}

export function createCameraRig(): CameraRig {
  return { yaw: 0, pitch: 0.12 }
}
