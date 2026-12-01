import { useCallback, useEffect, useState } from "react";
import api from "../../api";

export default function useFetch(url) {
  const [data, setData] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(
    () =>
      api.get(url)
        .then((r) => { setData(r.data); setError(""); })
        .catch(() => setError("Could not load data")),
    [url]
  );

  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}