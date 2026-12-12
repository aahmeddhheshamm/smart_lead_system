export interface MainModalProps {
  // locale key
  headerTitle: string
  draggable?: boolean
  closable?: boolean
  width?: string
  modal?: boolean
  position?: 'center' | 'right' | 'left' | 'top' | 'bottom'
}
