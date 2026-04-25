import { TimeRange } from '../shared/types'

/**
 * Parse time string in HH:MM format to minutes since midnight
 */
function parseTime(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Get current time in minutes since midnight
 */
function getCurrentMinutes(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

/**
 * Check if current time is within allowed time ranges
 * If no ranges are configured, always return true (always allowed)
 */
export function isWithinAllowedTime(ranges: TimeRange[]): boolean {
  // If no ranges configured, everything is allowed
  if (ranges.length === 0) {
    return true
  }

  const currentMinutes = getCurrentMinutes()

  for (const range of ranges) {
    const startMinutes = parseTime(range.start)
    const endMinutes = parseTime(range.end)

    // Handle ranges that cross midnight
    if (startMinutes > endMinutes) {
      if (currentMinutes >= startMinutes || currentMinutes <= endMinutes) {
        return true
      }
    } else {
      if (currentMinutes >= startMinutes && currentMinutes <= endMinutes) {
        return true
      }
    }
  }

  return false
}

/**
 * Validate time range format (HH:MM)
 */
export function validateTimeFormat(time: string): boolean {
  const timeRegex = /^([01]?\d|2[0-3]):([0-5]\d)$/
  return timeRegex.test(time)
}

/**
 * Check if time ranges overlap
 */
export function hasOverlap(ranges: TimeRange[]): boolean {
  for (let i = 0; i < ranges.length; i++) {
    for (let j = i + 1; j < ranges.length; j++) {
      const range1 = ranges[i]
      const range2 = ranges[j]

      const start1 = parseTime(range1.start)
      const end1 = parseTime(range1.end)
      const start2 = parseTime(range2.start)
      const end2 = parseTime(range2.end)

      // Check for overlap
      if (
        (start1 <= start2 && end1 >= start2) ||
        (start1 <= end2 && end1 >= end2) ||
        (start2 <= start1 && end2 >= start1) ||
        (start2 <= end1 && end2 >= end1)
      ) {
        return true
      }
    }
  }

  return false
}
