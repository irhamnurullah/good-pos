import { parseISO, startOfDay, endOfDay, format } from 'date-fns';

const formatDate = (date: Date | string) =>
  format(new Date(date), 'yyyy-MM-dd');
const startDate = (dateStr: string) => startOfDay(parseISO(dateStr));
const endDate = (dateStr: string) => endOfDay(parseISO(dateStr));

export { formatDate, startDate, endDate };
