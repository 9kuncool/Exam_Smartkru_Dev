import { Redirect } from 'expo-router';

export default function ExamIndexRedirect() {
  return <Redirect href={{ pathname: '/', params: { tab: 'exam' } }} />;
}
