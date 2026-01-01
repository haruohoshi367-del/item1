export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface MosaicConfig {
  pixelSize: number; // Size of the mosaic blocks (higher = more abstract)
  useBlur: boolean; // Not used yet, but for future extensibility
}
