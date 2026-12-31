import { useQuery } from '@tanstack/react-query';
import { fetchLecturerDashboard } from '../services/lecturer-dashboard-service';

export const useLecturerDashboard = () =>
    useQuery({
        queryKey: ['lecturer-dashboard'],
        queryFn: fetchLecturerDashboard,
    });
