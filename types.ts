
export enum ViewMode {
  CHAT = 'chat',
  LIVE = 'live',
  IMAGE_EDIT = 'image_edit',
  SVG_GEN = 'svg_gen',
  IMAGE_GEN = 'image_gen',
  ANIMATION_EDITOR = 'animation_editor'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  sources?: Array<{ web?: { uri: string; title: string }; maps?: { uri: string; title: string } }>;
  imageUrl?: string;
  videoUrl?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  type: ViewMode;
  lastUpdate: number;
}
