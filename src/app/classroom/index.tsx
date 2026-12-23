import { Redirect } from 'expo-router';

export default function ClassroomIndexRedirect() {
  return <Redirect href={{ pathname: '/', params: { tab: 'classroom' } }} />;
}
