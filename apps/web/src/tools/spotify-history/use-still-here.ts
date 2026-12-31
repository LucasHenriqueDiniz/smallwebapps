/** Whether what asked for a slow piece of work is still on the page, so an old file never saves itself late. */
import { useEffect, useRef } from "react";

export function useStillHere() {
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  return here;
}
