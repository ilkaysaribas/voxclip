import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import "./preview.css";

export default function SkeletonPreview() {
  return (
    <main className="sites-skeleton-shell" role="status">
      <div className="sites-skeleton-status">
        <SkeletonTheme baseColor="#eceae7" highlightColor="#f9f8f6" duration={2.8}>
          <p className="sites-skeleton-search-placeholder">Voices loading</p>
          <Skeleton width="62%" />
          <Skeleton width="84%" />
          <Skeleton width="40%" />
          <Skeleton width="70%" />
        </SkeletonTheme>
      </div>
    </main>
  );
}
