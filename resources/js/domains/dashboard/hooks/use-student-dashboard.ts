import { useQuery } from '@tanstack/react-query';
import { fetchStudentDashboard } from '../services/student-dashboard-service';

export const useStudentDashboard = () =>
    useQuery({
        queryKey: ['student-dashboard'],
        queryFn: fetchStudentDashboard,
    });
