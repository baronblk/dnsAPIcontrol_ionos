import type { Request, Response, NextFunction } from 'express'

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.setHeader('X-Auth-Required', 'true')
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  if (req.session.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' })
    return
  }
  next()
}
