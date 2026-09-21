export type NotificationPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported'

export const getNotificationPermission = (): NotificationPermissionStatus => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  return Notification.permission
}

export const requestNotificationPermission = async (): Promise<NotificationPermissionStatus> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }

  try {
    const permission = await Notification.requestPermission()
    return permission
  } catch {
    return 'denied'
  }
}

export const sendTimerNotification = (
  title: string,
  options?: { body?: string; icon?: string },
) => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return
  }

  if (Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body: options?.body,
        icon: options?.icon || '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'deepfocus-timer',
      })

      // Auto close after 8 seconds
      setTimeout(() => {
        notif.close()
      }, 8000)
    } catch {
      // Notification failed
    }
  }
}
