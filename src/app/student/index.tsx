import { Redirect } from 'expo-router';

export default function StudentIndexRedirect() {
  return <Redirect href={{ pathname: '/', params: { tab: 'student' } }} />;
}
