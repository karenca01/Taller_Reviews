import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import {
  badRequest,
  create,
  conflict,
  internalError,
  unauthorized,
} from "../lib/response";
import { withCors } from "../common/cors";
import { Review } from "../types/review";

const REVIEWS_TABLE = process.env.REVIEWS_TABLE!;

async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const callerId = event.requestContext.authorizer?.userId as string;

    if (!callerId) {
      return unauthorized("No se pudo identificar al usuario.");
    }

    if (!event.body) {
      return badRequest("El body es obligatorio.");
    }

    const body = JSON.parse(event.body);

    const { productId, orderId, rating, comment } = body;

    if (!productId) {
      return badRequest("El productId es obligatorio.");
    }

    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      return badRequest("La calificación debe ser un número entre 1 y 5.");
    }

    if (!comment || typeof comment !== "string") {
      return badRequest("El comentario es obligatorio.");
    }

    const now = new Date().toISOString();

    const review: Review = {
      productId,
      userId: callerId,
      orderId,
      rating,
      comment,
      createdAt: now,
      updatedAt: now,
    };

    await dynamo.send(
      new PutCommand({
        TableName: REVIEWS_TABLE,
        Item: review,
        ConditionExpression:
          "attribute_not_exists(productId) AND attribute_not_exists(userId)",
      })
    );

    return create({
      message: "Reseña creada correctamente.",
      review,
    });
  } catch (error: any) {
    console.error("Error en createReview: ", error);

    if (error.name === "ConditionalCheckFailedException") {
      return conflict("Este usuario ya creó una reseña para este producto.");
    }

    return internalError();
  }
}

export const createReview = withCors(handler);