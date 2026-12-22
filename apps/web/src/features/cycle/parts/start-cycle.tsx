import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { describeToday } from '../../../shared/date/days.ts'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Segments } from '../../../shared/navigation/segments.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { startCycle } from '../cycles-query.ts'

const lengths = [
  { value: '1', label: '1 week' },
  { value: '2', label: '2 weeks' },
  { value: '3', label: '3 weeks' },
  { value: '4', label: '4 weeks' },
]

export function StartCycle({ teamId, number }: { teamId: string; number: number }) {
  const [weeks, setWeeks] = useState('2')
  const queryClient = useQueryClient()
  const start = useMutation({
    mutationFn: () => startCycle(teamId, { startsOn: describeToday(), weeks: Number(weeks) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cycles', teamId] }),
  })
  return (
    <motion.section
      variants={cascade}
      initial="hidden"
      animate="shown"
      className="mx-auto flex max-w-sm flex-col items-start px-5 pt-[16vh] pb-16"
    >
      <motion.h2 variants={rise} className="text-xl font-semibold tracking-tight">
        {number === 1 ? 'Start your first cycle' : `Start cycle ${number}`}
      </motion.h2>
      <motion.p variants={rise} className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">
        A cycle is a short stretch of time with a set list of issues. It starts today.
      </motion.p>
      <motion.div variants={rise} className="my-5">
        <Segments label="Length" value={weeks} choices={lengths} onChange={setWeeks} />
      </motion.div>
      <motion.div variants={rise}>
        <Button look="main" disabled={start.isPending} onClick={() => start.mutate()}>
          Start cycle {number}
        </Button>
      </motion.div>
      {start.error && (
        <p role="alert" className="mt-3 text-danger">
          {start.error.message}
        </p>
      )}
    </motion.section>
  )
}
