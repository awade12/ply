const colors = ['#3f7f72', '#94713a', '#4a669e', '#7a5c9e', '#8a5560', '#55773f']

export function findPersonColor(id: string) {
  const total = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  return colors[total % colors.length]
}
