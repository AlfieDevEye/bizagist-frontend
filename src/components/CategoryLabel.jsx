import { Link } from 'react-router-dom';

export function CategoryLabel({ category }) {
  if (!category) return null;
  return (
    <Link className="category-label" to={`/categories/${category.slug}`}>
      {category.name}
    </Link>
  );
}
