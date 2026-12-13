import { TRPCError } from "@trpc/server";
import { PAGINATION } from "@/config/constants";
import { db } from "@/lib/db";
import {
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";
import z from "zod";

export const executionsRouter = createTRPCRouter({

  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const result = await db.execution.findFirst({
        where: {
          id: input.id,
          workflow: {userId: ctx.auth.user.id},
        },
        include: {
          workflow: {
            select: {
              id: true,
              name: true
            }
          },
        }
      });

      if (!result) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Execution not found",
        });
      }

      return result;
    }),

  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().default(PAGINATION.DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(PAGINATION.MIN_PAGE_SIZE)
          .max(PAGINATION.MAX_PAGE_SIZE)
          .default(PAGINATION.DEFAULT_PAGE_SIZE),
        search: z.string().default(""),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, pageSize } = input;

const [items, totalCount] = await Promise.all([
  db.execution.findMany({
    skip: (page - 1) * pageSize,
    take: pageSize,
    where:{
      workflow: {
        userId: ctx.auth.user.id,
      },    
    },
    orderBy: {
      startedAt: "desc", 
    },
    include: {
      workflow: {
        select: {
          id: true,
          name: true,
        },
      },
    },
     
  }),
  db.execution.count({
    where: {
      workflow: {
        userId: ctx.auth.user.id,
      },
    },
  }),
]);

      const totalPages = Math.ceil(totalCount / pageSize);

      return {
        items,
        page,
        pageSize,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      };
    }),
});
