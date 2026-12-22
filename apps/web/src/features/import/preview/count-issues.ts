export const countIssues = (count: number) =>
  count === 1 ? '1 issue' : `${count.toLocaleString()} issues`
